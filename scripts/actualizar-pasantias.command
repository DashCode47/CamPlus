#!/bin/zsh
# Doble clic: busca pasantías y empleos de medio tiempo nuevos en Multitrabajos y los deja en el panel,
# en Empleos > Por aprobar. Con --prueba solo muestra lo que traería.
#
# La clave está en el llavero de macOS ("camplus-pasantias"), no en este archivo.
# Si Multitrabajos no responde, se detiene: no intenta saltarse el bloqueo.

FUNCION='https://aypaifpbtykozsurpoyq.supabase.co/functions/v1/import-internships'
SITIO='https://www.multitrabajos.com'
PANEL='https://camplus-admin.vercel.app'

T=$(mktemp -d) || exit 1
trap 'rm -rf "$T"' EXIT
falla() { print "\n✗ $1\n"; exit 1; }

CLAVE=$(security find-generic-password -a camplus -s camplus-pasantias -w 2>/dev/null) \
  || falla 'No encuentro la clave en el llavero de esta Mac.'

print '\nLeyendo la lista de Multitrabajos…'
curl -sf -m 40 -A 'CamPlusBot/1.0' -o "$T/avisos.xml" "$SITIO/sitemap_avisos_bum.xml" \
  || falla 'Multitrabajos no entregó la lista. Prueba más tarde; si sigue igual, puede que ya no permita leerla.'
# Sin la lista de empresas también funciona: solo quedan más nombres por completar.
curl -sf -m 20 -A 'CamPlusBot/1.0' -o "$T/empresas.xml" "$SITIO/sitemap_empresas_bum.xml" || : > "$T/empresas.xml"

PRUEBA=0; [[ "$1" == '--prueba' ]] && PRUEBA=1
/usr/bin/python3 -I - "$T" "$PRUEBA" <<'PY' || falla 'No pude preparar la lista.'
import json, sys
t, prueba = sys.argv[1], sys.argv[2] == '1'
leer = lambda n: open(f'{t}/{n}', encoding='utf-8', errors='replace').read()
json.dump({'dryRun': prueba, 'sitemap': leer('avisos.xml'), 'companyList': leer('empresas.xml')}, open(f'{t}/envio.json', 'w'))
PY

print 'Enviando a CamPlus…'
curl -s -m 120 -o "$T/respuesta.json" -X POST "$FUNCION" -H 'Content-Type: application/json' \
  -H @<(print -r -- "x-internships-key: $CLAVE") --data-binary @"$T/envio.json" \
  || falla 'No pude conectar con CamPlus. Revisa tu internet.'

/usr/bin/python3 -I - "$T/respuesta.json" <<'PY' || falla 'CamPlus no pudo guardar las ofertas.'
import json, sys
try: r = json.load(open(sys.argv[1], encoding='utf-8'))
except ValueError: sys.exit('Respuesta inesperada de CamPlus.')
if 'ads' not in r: sys.exit(f"CamPlus respondió: {r.get('error') or r}")
if r.get('dryRun'):
    print(f"\nPRUEBA, no se guardó nada. Traería {len(r['brought'])} de {r['waiting']}:")
    print('\n'.join('  · ' + x for x in r['brought']))
else:
    print(f"\n✓ Ofertas nuevas por aprobar: {r['brought']}")
    print(f"  Quedan para la próxima: {r['waiting']}")
    print(f"  Apagadas porque ya no están en Multitrabajos: {r['closed']}")
    for e in r['errors']: print('  ! ' + e)
PY

if (( ! PRUEBA )); then
  print "\nApruébalas en $PANEL (Empleos > Por aprobar).\n"
fi
