import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

def rw(p, f):
    s = open(p, encoding='utf8').read()
    n = f(s)
    assert n != s, p
    open(p, 'w', encoding='utf8').write(n)

# ---- ícones novos (piscina, varanda gourmet)
def ic(s):
    s = s.replace("  // pegada de pet", "  // escada de piscina com ondas\n  piscina:\n    'M22 10a4 4 0 0 1 8 0M22 10v28M30 10v28M22 18h8M22 28h8M36 14a4 4 0 0 1 8 0M36 14v24M44 14v24M36 22h8M6 46c3 0 4-2 7-2s4 2 7 2 4-2 7-2 4 2 7 2 4-2 7-2 4 2 7 2 4-2 7-2M6 54c3 0 4-2 7-2s4 2 7 2 4-2 7-2 4 2 7 2 4-2 7-2 4 2 7 2 4-2 7-2',\n  // churrasqueira da varanda gourmet\n  varandaGourmet:\n    'M8 30h48a24 24 0 0 1-48 0zM20 50l-4 8M44 50l4 8M24 22c0-3 3-3 3-6M32 22c0-3 3-3 3-6M40 22c0-3 3-3 3-6M14 30v-8h36v8',\n  // pegada de pet", 1)
    return s
rw('components/IconeLinha.astro', ic)

# ---- home: 6 atalhos com dado real, sem neon
def home(s):
    a = s.index("const COLECOES_ICONES = [")
    b = s.index("] as const;", a) + len("] as const;")
    novo = """const COLECOES_ICONES = [
  { nome: 'Frente mar', q: 'caract=frente-mar', url: '/imoveis/frente-mar', icone: 'frenteMar' },
  { nome: 'Vista mar', q: 'caract=vista-mar', url: '/imoveis/vista-mar', icone: 'vistaMar' },
  { nome: 'Imóveis com piscina', q: 'caract=piscina', url: '/imoveis?caract=piscina', icone: 'piscina' },
  { nome: 'Imóveis com varanda gourmet', q: 'caract=varanda-gourmet', url: '/imoveis?caract=varanda-gourmet', icone: 'varandaGourmet' },
  { nome: 'Imóveis mobiliados', q: 'caract=mobiliado', url: '/imoveis?caract=mobiliado', icone: 'mobiliado' },
  { nome: 'Aceita permuta', q: 'caract=permuta', url: '/imoveis?caract=permuta', icone: 'permuta' },
  { nome: 'Na planta', q: 'caract=na-planta', url: '/imoveis?caract=na-planta', icone: 'naPlanta' },
  { nome: 'Aceita financiamento', q: 'caract=financiamento', url: '/imoveis?caract=financiamento', icone: 'financiamento' },
] as const;"""
    s = s[:a] + novo + s[b:]
    s = s.replace("    <Neon />\n", "")
    s = s.replace("import Neon from '../components/Neon.astro';\n", "")
    s = s.replace('<IconeLinha nome={a.icone} tamanho={64} />', '<IconeLinha nome={a.icone} tamanho={64} />')
    return s
rw('pages/index.astro', home)

# ---- cookies: botão azul "Aceito"
rw('scripts/metricas.ts', lambda s: s.replace("acceptAllBtn: 'Aceitar',", "acceptAllBtn: 'Aceito',", 1))
print('ok')
