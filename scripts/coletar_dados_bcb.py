"""Coleta os dados abertos do Banco Central para a página /dados-praia-grande (09/11/2026, pedido do Samuel).

Grava src/data/dados_bcb.json (o site lê no build; nenhuma chamada ao BC na hora da visita).
Fontes (dados abertos do BCB, sem chave):
  - Olinda TaxaJuros: taxa média por banco, modalidades de financiamento imobiliário (último mês disponível).
  - SGS: 432 (meta Selic), 13522 (IPCA 12 meses), 7456 (INCC-M mensal), 20772 (taxa média do financiamento imobiliário, mercado).
Regra anti-ban do Samuel: pausa aleatória de 10 a 20 s entre consultas ao mesmo servidor; para no 1º 403/429/5xx.
Uso: python -I scripts/coletar_dados_bcb.py
"""
from __future__ import annotations

import json
import random
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'src' / 'data' / 'dados_bcb.json'
UA = 'laupp-site/1.0 (coleta mensal de dados abertos)'
OLINDA = 'https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/odata/TaxasJurosMensalPorMes'
SGS = {'selic_meta': 432, 'ipca_12m': 13522, 'incc_m': 7456, 'financ_imob_media': 20772}


class Parar(Exception):
    pass


def pausa() -> None:
    time.sleep(random.uniform(10, 20))


def baixar(url: str) -> object:
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        if e.code in (403, 429) or e.code >= 500:
            raise Parar(f'{e.code} em {url}') from e
        raise


def consulta(q: dict[str, str]) -> str:
    # O Olinda recusa o "$" codificado (%24): só os valores são codificados.
    return '&'.join(f"{k}={urllib.parse.quote(v, safe='')}" for k, v in q.items())


def taxas_por_banco() -> dict:
    # 1ª consulta: mês mais recente publicado.
    mes = baixar(f"{OLINDA}?{consulta({'$top': '1', '$orderby': 'anoMes desc', '$format': 'json'})}")['value'][0]['anoMes']
    pausa()
    q = consulta({'$top': '10000', '$filter': f"anoMes eq '{mes}'", '$format': 'json'})
    linhas = [x for x in baixar(f'{OLINDA}?{q}')['value'] if 'imobili' in x['Modalidade'].lower()]
    por_mod: dict[str, list[dict]] = {}
    for x in linhas:
        por_mod.setdefault(x['Modalidade'], []).append({
            'banco': x['InstituicaoFinanceira'].strip(),
            'mensal': round(float(x['TaxaJurosAoMes']), 2),
            'anual': round(float(x['TaxaJurosAoAno']), 2),
        })
    for m in por_mod:
        por_mod[m].sort(key=lambda b: b['anual'])
    return {'mes': mes, 'modalidades': por_mod}


def sgs(serie: int) -> dict:
    j = baixar(f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.{serie}/dados/ultimos/1?formato=json')
    return {'serie': serie, 'data': j[0]['data'], 'valor': float(j[0]['valor'])}


def main() -> int:
    saida: dict = {'coletadoEm': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'fonte': 'Banco Central do Brasil (dados abertos)'}
    try:
        saida['taxasPorBanco'] = taxas_por_banco()
        saida['indicadores'] = {}
        for i, (nome, serie) in enumerate(SGS.items()):
            if i:
                pausa()
            saida['indicadores'][nome] = sgs(serie)
            print(nome, saida['indicadores'][nome], flush=True)
    except Parar as e:
        print(f'PAREI: {e}', file=sys.stderr)
        return 2
    SAIDA.write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding='utf-8')
    n = sum(len(v) for v in saida['taxasPorBanco']['modalidades'].values())
    print(f"ok: {SAIDA} | mês {saida['taxasPorBanco']['mes']} | {len(saida['taxasPorBanco']['modalidades'])} modalidades, {n} linhas")
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
