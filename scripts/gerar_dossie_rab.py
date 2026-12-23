#!/usr/bin/env python3
"""Gera os arquivos da consulta gratuita "Dossiê P.L.A" a partir dos dados abertos da ANAC.

Fontes (públicas):
- RAB: https://sistemas.anac.gov.br/dadosabertos/Aeronaves/RAB/dados_aeronaves.csv
- Diretrizes de Aeronavegabilidade (DA) da ANAC.

Regra da P.L.A: proprietário, operador, data e valor de venda NUNCA entram nos arquivos
publicados (as colunas são descartadas aqui).

Saída: public/dossie/rab/<3 primeiras letras>.json  e  public/dossie/info.json
Uso: python3 scripts/gerar_dossie_rab.py [rab.csv] [da.csv]
"""
import csv, io, json, os, re, sys, urllib.request, collections

BASE = 'https://sistemas.anac.gov.br/dadosabertos/Aeronaves/'
URL_RAB = BASE + 'RAB/dados_aeronaves.csv'
URL_DA = BASE + 'Diretrizes%20de%20Aeronavegabilidade/Diretrizes%20de%20Aeronavegabilidade.csv'
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'dossie')


def ler(fonte, url):
    if fonte and os.path.exists(fonte):
        txt = open(fonte, encoding='utf-8-sig').read()
    else:
        req = urllib.request.Request(url, headers={'User-Agent': 'dossie-pla/1.0'})
        txt = urllib.request.urlopen(req, timeout=300).read().decode('utf-8-sig')
    linhas = txt.splitlines()
    atualizado = linhas[0].replace('Atualizado em:', '').strip()
    return atualizado, list(csv.DictReader(io.StringIO('\n'.join(linhas[1:])), delimiter=';'))


def norm(s):
    return re.sub(r'[^A-Z0-9]', '', (s or '').upper())


def data_br(d):  # 29052027 -> 2027-05-29
    d = (d or '').strip()
    return f'{d[4:]}-{d[2:4]}-{d[:2]}' if re.fullmatch(r'\d{8}', d) else ''


def main():
    at_rab, rab = ler(sys.argv[1] if len(sys.argv) > 1 else None, URL_RAB)
    at_da, das = ler(sys.argv[2] if len(sys.argv) > 2 else None, URL_DA)

    da_mod = collections.defaultdict(list)
    for x in das:
        if x.get('Status') != 'E':  # só DA em vigor
            continue
        item = [x['Número'].strip(), (x['Sistema'] or '').strip().capitalize(), x['Efetividade'].strip()]
        lst = da_mod[norm(x['Modelo'])]
        if item not in lst:
            lst.append(item)

    shards = collections.defaultdict(dict)
    da_por_shard = collections.defaultdict(dict)
    for x in rab:
        m = x['MARCAS'].strip().upper()
        if not re.fullmatch(r'P[PRSTU][A-Z0-9]{3}', m):
            continue
        gr = (x['DS_GRAVAME'] or '').strip().upper()
        rec = {
            'mo': x['DS_MODELO'].strip(), 'fa': x['NM_FABRICANTE'].strip(), 'an': x['NR_ANO_FABRICACAO'].strip(),
            'se': x['NR_SERIE'].strip(), 'ti': x['CD_TIPO_ICAO'].strip(), 'po': x['TP_POUSO'].strip(),
            'mt': x['TP_MOTOR'].strip(), 'qm': x['QT_MOTOR'].strip(), 'as': x['NR_ASSENTOS'].strip(),
            'pm': x['NR_PMD'].strip(), 'ca': x['TP_CA'].strip(), 'cat': x['DS_CATEGORIA_HOMOLOGACAO'].strip(),
            'cva': data_br(x['DT_VALIDADE_CVA']), 'in': x['CD_INTERDICAO'].strip(),
            'cn': bool(x['DT_CANC'].strip()), 'mc': x['DS_MOTIVO_CANC'].strip(),
            # só se há ou não gravame; nunca quem é o credor/proprietário
            'gv': 0 if (not gr or 'NENHUM' in gr or 'CANCELADA' in gr or 'RESERVADAS' in gr) else 1,
            'op': x['TP_OPERACAO'].strip(),
        }
        k = m[:3]
        shards[k][m] = rec
        nm = norm(rec['mo'])
        if nm in da_mod:
            da_por_shard[k][nm] = da_mod[nm]

    pasta = os.path.join(OUT, 'rab')
    os.makedirs(pasta, exist_ok=True)
    for f in os.listdir(pasta):
        os.remove(os.path.join(pasta, f))
    for k, d in shards.items():
        with open(os.path.join(pasta, f'{k}.json'), 'w', encoding='utf-8') as fh:
            json.dump({'a': d, 'da': da_por_shard[k]}, fh, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(OUT, 'info.json'), 'w', encoding='utf-8') as fh:
        json.dump({'rab': at_rab, 'da': at_da, 'total': sum(len(v) for v in shards.values())}, fh)
    print('aeronaves', sum(len(v) for v in shards.values()), 'arquivos', len(shards), 'RAB', at_rab)


if __name__ == '__main__':
    main()
