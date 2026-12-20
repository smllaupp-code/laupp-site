"""Gera src/data/lancamentos.json do laupp.com.br a partir do site antigo (lauppimovel) + tabelas novas do Drive.

NÃO acessa a rede: usa os PDFs que o atualizador do site antigo já baixou (modo seco) em
site_lauppimovel/scripts/lancamentos_lib/baixadas/<slug>__<k>.pdf (data do arquivo = ModTime do Drive, o rclone preserva).
Lê cada tabela com o MESMO leitor determinístico (lancamentos_lib/unidades.py). Nada de I.A.

Regra do Samuel: dado só real, conferido na tabela. Um lançamento só fica `publicar: true` se a leitura da tabela
NOVA passar em todas as conferências abaixo; senão fica `publicar: false` com `revisar` = motivo (não aparece no site).
  1. leitor leu a tabela (não é transcrição manual antiga) e achou unidades;
  2. todas as unidades com preço legível e >= R$ 100 mil;
  3. unidade de referência com soma do plano fechando o total (somaConfere);
  4. entrada entre 0 e 60% do preço; saldo bancário >= 10% do preço;
  5. preço da mesma unidade variou entre -8% e +12% desde setembro;
  6. entrada (% do preço) não mudou mais que 2x desde setembro (plano novo = revisar).

Uso:  python -I scripts/lancamentos_portar.py            (grava src/data/lancamentos.json e mostra o relatório)
"""
from __future__ import annotations

import json
import math
import os
import re
import sys
from datetime import datetime

if os.environ.get('LANC_ARQUIVO_PROPRIO') != '1':  # trava de 10/11/2026
    sys.exit('PARADO: desde 10/11/2026 os lançamentos vêm do ImobDeal (decisão do Samuel). Este script regravaria '
             'src/data/lancamentos.json com os lançamentos antigos. Para rodar mesmo assim: LANC_ARQUIVO_PROPRIO=1.')

ANT = r'D:\ProjetosClaude\Sistemas\site_lauppimovel'
LIB = os.path.join(ANT, 'scripts', 'lancamentos_lib')
sys.path.insert(0, LIB)
sys.path.insert(0, os.path.join(ANT, 'scripts'))

from unidades import LEITORES  # noqa: E402
import lancamentos_atualizar as LA  # noqa: E402  (só funções puras: campos_card, nova_referencia, data_da_tabela)

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(APP, 'src', 'data', 'lancamentos.json')
ANT_JSON = os.path.join(ANT, 'src', 'data', 'lancamentos.json')
GEO = os.path.join(ANT, 'src', 'data', 'lancamentos_geo.json')
REG = os.path.join(LIB, 'fontes_drive.json')
BAIXADAS = os.path.join(LIB, 'baixadas')
MANUAIS = {'pettra-itarare', 'solange-brant'}  # leitor = transcrição manual da tabela de 11/09 (ignora o PDF)

CREDITOS = {  # site_lauppimovel/src/data/creditos.ts (CREDITOS_CONSTRUTORAS) — imagens de construtora com crédito
    'copenhagen': ('Construtora Martino', 'https://construtoramartino.com.br/empreendimentos/copenhagen/'),
    'jequitiba': ('Construtora Arco Íris', 'https://drive.google.com/drive/folders/11lL3J4XihXHCLUwaFGACU-yV4kYJu66Z'),
    'arcoli-4': ('Smartcon Construtora', 'https://alcstudio.com.br/clientes/Arcoli4/'),
    'placido-carvalho': ('MEC Empreendimentos', 'https://www.mecempreendimentos.com.br/placidocarvalho'),
    'paolo-veronese': ('Credlar Construtora', 'https://www.credlarconstrutora.com.br/imoveis/edificio-paolo-veronese-2'),
}

TAXA_ANO, PRAZO, COMPROMETIMENTO = 0.115, 420, 0.3


def parcela_sac(saldo: float) -> float:
    i = (1 + TAXA_ANO) ** (1 / 12) - 1
    return saldo / PRAZO + saldo * i if saldo and saldo > 0 else 0.0


def renda_card(mod: str, parcela: float | None, saldo: dict | None) -> int | None:
    """Mesma regra de src/lib/lanc_calc.ts (cabeNoBolso/rendaNecessaria): direto = mensal; banco = 1ª SAC do saldo."""
    tipo = (saldo or {}).get('tipo') or ''
    direto = mod == 'direto' or (re.search(r'direto|propriet', tipo, re.I) and not re.search(r'banc', tipo, re.I))
    base = (parcela or 0) if direto else parcela_sac((saldo or {}).get('valor') or 0)
    return math.ceil(base / COMPROMETIMENTO / 100) * 100 if base else None


def limpar(u: dict) -> dict:
    out = {k: v for k, v in u.items() if v not in (None, [], '') and k != 'alternativo'}
    if isinstance(out.get('saldo'), dict):
        out['saldo'] = {k: v for k, v in out['saldo'].items() if v is not None}
    return out


def pdfs_de(slug: str, n: int) -> list[str]:
    """Tabela mais nova: baixadas/ (o modo seco só baixa o que mudou no Drive). Sem ela, o Drive não mudou desde a
    última aplicação e a tabela em vigor é a cópia em tabelas/."""
    novas = [os.path.join(BAIXADAS, f'{slug}__{k}.pdf') for k in range(n)]
    if all(os.path.exists(p) for p in novas):
        return novas
    return [os.path.join(LIB, 'tabelas', f'{slug}__{k}.pdf') for k in range(n)]


def conferir(l: dict, novas: list[dict], ref: dict | None) -> list[str]:
    prob: list[str] = []
    ruins = [u['apto'] for u in novas if not isinstance(u.get('preco'), (int, float)) or u['preco'] < 100_000]
    if ruins:
        prob.append(f'preço ilegível ou abaixo de R$ 100 mil em {len(ruins)} unidade(s) ({", ".join(ruins[:6])}) — leitura errada da tabela nova')
    if not ref:
        return prob + ['sem unidade de referência confiável na tabela nova']
    p = ref.get('preco') or 0
    if not ref.get('somaConfere', False):
        prob.append(f'apto {ref["apto"]}: soma do plano não fecha o total')
    ent = ref.get('entrada')
    if ent is None or ent <= 0 or (p and ent > 0.6 * p):
        prob.append(f'apto {ref["apto"]}: entrada {LA.br(ent)} fora do esperado para preço {LA.br(p)}')
    sd = ref.get('saldo') or {}
    if sd.get('financiado') and p and (sd.get('valor') or 0) < 0.10 * p:
        prob.append(f'apto {ref["apto"]}: saldo financiado {LA.br(sd.get("valor"))} menor que 10% do preço (leitura errada)')
    if ref['apto'] == str(l['apto']) and l.get('total'):
        var = p / l['total'] - 1
        if not -0.08 <= var <= 0.12:
            prob.append(f'apto {ref["apto"]}: preço {LA.br(l["total"])} → {LA.br(p)} ({var:+.1%}) fora da faixa esperada')
    if ent and p and l.get('entrada') and l.get('total'):
        r0, r1 = l['entrada'] / l['total'], ent / p
        if r1 > 2 * r0 or r1 < r0 / 2:
            prob.append(f'plano de pagamento mudou (entrada {r0:.0%} → {r1:.0%} do preço): conferir a tabela')
    return prob


def texto_ainda_vale(texto: str | None, card: dict, apto_antigo: str) -> bool:
    """O texto editorial do site antigo cita apto e valores; só serve se tudo o que ele cita continua igual."""
    if not texto:
        return False
    if str(card['apto']) != str(apto_antigo) and re.search(rf'\b{re.escape(str(apto_antigo))}\b', texto):
        return False
    valores = {round(v) for v in [card.get('total'), card.get('entrada'), card.get('parcela'),
                                  (card.get('chaves') or {}).get('valor'), (card.get('saldo') or {}).get('valor')] if v}
    for m in re.finditer(r'R\$\s*([\d.]+(?:,\d{2})?)', texto):
        v = round(float(m.group(1).replace('.', '').replace(',', '.')))
        if v not in valores and not any(abs(v - x) <= 1 for x in valores):
            return False
    return True


def main() -> int:
    antigo = json.load(open(ANT_JSON, encoding='utf-8'))
    reg = json.load(open(REG, encoding='utf-8'))
    geo = json.load(open(GEO, encoding='utf-8')).get('pontos', {})
    itens, relatorio = [], []
    for l0 in antigo['itens']:
        l = json.loads(json.dumps(l0))  # cópia
        slug = l['slug']
        pdfs = pdfs_de(slug, len(reg.get(slug, {}).get('drive', [])) or 1)
        faltam = [p for p in pdfs if not os.path.exists(p)]
        prob: list[str] = []
        novas: list[dict] = []
        ref = None
        mtime = None
        if faltam:
            prob.append('tabela do Drive não baixada')
        else:
            mtime = datetime.fromtimestamp(max(os.path.getmtime(p) for p in pdfs))
            if slug in MANUAIS:
                prob.append('tabela é só imagem e o leitor é a transcrição manual de 11/09: a tabela nova '
                            f'(Drive {mtime:%d/%m/%Y}) precisa ser conferida à mão')
            else:
                try:
                    novas = LEITORES[slug](pdfs) or []
                except Exception as e:  # layout novo
                    prob.append(f'leitor não leu a tabela nova (layout mudou: {str(e)[:80]})')
                if not novas and not prob:
                    prob.append('leitor não achou unidade disponível na tabela nova (layout mudou?)')
                import fitz
                txt = ' '.join(pg.get_text() for p in pdfs for pg in fitz.open(p))
                if re.search(r'somente ser[áa] comercializado ap[óo]s o registro', txt, re.I):
                    prob.append('a própria tabela diz que o empreendimento "somente será comercializado após o registro no '
                                'cartório" (sem R.I.): não anunciar até ter o registro')
                if novas:
                    ref = next((u for u in novas if u['apto'] == str(l['apto'])), None) or LA.nova_referencia(l, novas)
                    prob += conferir(l, novas, ref)
        ponto = geo.get(slug) or {}
        base = {
            'lat': ponto.get('lat'), 'lng': ponto.get('lng'), 'precisao': ponto.get('precisao'),
            'credito': ({'construtora': CREDITOS[slug][0], 'fonte': CREDITOS[slug][1]} if slug in CREDITOS
                        else {'construtora': l['construtora'], 'fonte': ''}),
        }
        for k in ('dormsTexto', 'vagasTexto', 'localizacao', 'caracteristicas', 'pdf', 'atualizado_em', 'preco_m2', 'rendaEstimada'):
            l.pop(k, None)
        if prob:
            l.update(base, publicar=False, revisar='; '.join(prob),
                     conferencia=f'Tabela nova NÃO aplicada. Números de setembro guardados só para referência (tabela de {l["atualizado"]}).')
            l['unidades'] = []  # fora do site: unidades de setembro não servem (e deixariam o JSON pesado no worker)
            itens.append(l)
            relatorio.append(('REVISAR', slug, l['revisar']))
            continue
        card = LA.campos_card(ref)
        apto_antigo, total_antigo = str(l['apto']), l['total']
        data = LA.data_da_tabela(pdfs)
        l.update(card)
        l['entradaNota'] = card.get('entradaNota')
        l['parcela'] = card.get('parcela')
        renda_antiga = l['renda']
        l['renda'] = renda_card(l['mod'], l['parcela'], l.get('saldo')) or l['renda']
        if l['renda'] != renda_antiga or not l.get('rendaFormula'):  # fórmula antiga pode ter nota própria (ex.: Paolo Veronese)
            l['rendaFormula'] = ('Parcela mensal da tabela ÷ 30% da renda' if l['mod'] == 'direto'
                             else f'1ª parcela SAC do saldo de R$ {LA.br((l.get("saldo") or {}).get("valor") or 0)} (35 anos, 11,5% a.a.) ÷ 30% da renda')
        l['atualizado'], l['atualizadoTipo'] = (data, 'tabela') if data else (f'{mtime:%d/%m/%Y}', 'recebimento')
        if not texto_ainda_vale(l.get('texto'), card, apto_antigo):
            l['texto'] = None  # a página monta um texto só com fatos da tabela
        l['unidades'] = [limpar(u) for u in novas]
        areas = [u['area'] for u in novas if u.get('area')]
        if areas:
            l['areaMin'], l['areaMax'] = min(areas), max(areas)
        l.update(base, publicar=True, revisar=None,
                 conferencia=f'Tabela do Drive ({l["atualizadoTipo"]} {l["atualizado"]}) lida pelo leitor determinístico em '
                             f'{datetime.now():%d/%m/%Y}; {len(novas)} unidades disponíveis; referência apto {card["apto"]}.')
        itens.append(l)
        mud = '' if (apto_antigo == str(card['apto']) and abs(total_antigo - card['total']) < 1) else \
            f' | apto {apto_antigo} R$ {LA.br(total_antigo)} → apto {card["apto"]} R$ {LA.br(card["total"])}'
        relatorio.append(('OK', slug, f'{l["atualizado"]} ({l["atualizadoTipo"]}), {len(novas)} unid.{mud}'))
    saida = {
        'geradoEm': datetime.now().strftime('%Y-%m-%dT%H:%M:%S'),
        'fonte': 'Tabelas das construtoras no Drive "7. LANÇAMENTOS" (só leitura), lidas por scripts/lancamentos_portar.py',
        'metodo': antigo.get('metodo', {}),
        'itens': itens,
    }
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    with open(SAIDA, 'w', encoding='utf-8') as f:
        json.dump(saida, f, ensure_ascii=False, indent=1)
    for st, slug, txt in sorted(relatorio):
        print(f'{st:8} {slug:22} {txt}')
    print(f'\n{sum(1 for r in relatorio if r[0] == "OK")} publicados, {sum(1 for r in relatorio if r[0] != "OK")} para revisão → {SAIDA}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
