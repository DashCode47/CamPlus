-- =====================================================================
-- Filtro de confesiones v2
-- ---------------------------------------------------------------------
-- 1. Datos personales sobre el texto original:
--    * Teléfonos/cédulas: 9+ dígitos una vez quitados espacios, guiones y
--      puntos entre ellos ("099 123 4567"). Los años ("2024 2025") no
--      llegan a 9.
--    * Correos.
-- 2. Normalización antes de buscar insultos:
--    minúsculas -> sin tildes -> números/símbolos a letras (h1jueput4) ->
--    letras repetidas a una (imbeciiil, perra -> pera) -> puntuación a
--    espacio. Un '*' cuenta como cualquier vocal (p*ta).
-- 3. Tres listas:
--    * Palabras completas (siempre ofensivas).
--    * Frases dirigidas a alguien (perra/zorra/retrasado solo con
--      "eres", "maldita", etc.; amenazas "te voy a matar").
--    * Texto pegado sin espacios para palabras largas inequívocas
--      ("h i j u e p u t a").
-- Las palabras se escriben ya normalizadas (sin tildes, sin letras dobles).
-- =====================================================================

create or replace function public.confession_content_problem(p_content text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  raw text := lower(coalesce(p_content, ''));
  t text;
  compact text;
  -- Palabras completas, siempre ofensivas.
  words text[] := array[
    'hijueputa', 'hijodeputa', 'hijo de puta', 'hpta', 'hdp', 'ctm',
    'malparido', 'malparida', 'cabron', 'cabrona', 'imbecil',
    'verga', 'careverga', 'puto', 'puta', 'putas', 'putos',
    'pendejo', 'pendeja', 'pendejos', 'pendejas', 'gonorea',
    'mierda', 'cojudo', 'cojuda', 'cojudos', 'chucha',
    'maricon', 'maricones', 'marica',
    'longo', 'longa', 'negro de mierda', 'indio de mierda', 'cholo de mierda',
    'suicidate', 'matate'
  ];
  word_re text;
begin
  -- 1. Datos personales (texto original).
  if regexp_replace(raw, '(\d)[\s\-\.]+(?=\d)', '\1', 'g') ~ '\d{9,}' then
    return 'No incluyas números de teléfono ni de cédula.';
  end if;
  if raw ~ '[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}' then
    return 'No incluyas correos electrónicos.';
  end if;

  -- 2. Normalización.
  t := translate(raw, 'áàäâéèëêíìïîóòöôúùüû', 'aaaaeeeeiiiioooouuuu');
  t := translate(t, '013457@$', 'oieastas');
  t := regexp_replace(t, '(.)\1+', '\1', 'g');
  t := regexp_replace(t, '[^a-zñ*]+', ' ', 'g');
  compact := regexp_replace(t, '[^a-zñ]', '', 'g');

  -- 3a. Palabras completas; cada vocal acepta también '*'.
  word_re := regexp_replace(array_to_string(words, '|'), '([aeiou])', '[\1*]', 'g');
  if t ~ ('\m(' || word_re || ')\M') then
    return 'Tu confesión tiene lenguaje ofensivo. Cuéntalo sin insultos.';
  end if;

  -- 3b. Dirigido a alguien.
  if t ~ '\m(eres|sos|es|son|seas|maldit[oa]s?|pinches?) (un[oa]?s? )?(zoras?|retrasad[oa]s?|mongol[oa]?s?|mongolit[oa]s?|subnormal(es)?)\M'
     or t ~ '\m(eres|sos|seas|maldit[oa]s?|pinches?) (una?s? )?peras?\M'
     or t ~ '\mretrasad[oa]s? mental(es)?\M' then
    return 'Tu confesión tiene lenguaje ofensivo. Cuéntalo sin insultos.';
  end if;
  if t ~ '\m(te|los|las|lo|la) (voy a |vamos a |van a )?(matar|violar)\M'
     or t ~ '\mte (mato|violo)\M' then
    return 'Nada de amenazas. Si alguien está en peligro, busca ayuda en Bienestar Estudiantil.';
  end if;

  -- 3c. Letras separadas o pegadas ("h i j u e p u t a").
  if compact ~ '(hijueputa|hijodeputa|malparid|careverga|gonorea|suicidate|imbecil)' then
    return 'Tu confesión tiene lenguaje ofensivo. Cuéntalo sin insultos.';
  end if;

  return null;
end;
$$;

revoke all on function public.confession_content_problem(text) from public, anon, authenticated;
