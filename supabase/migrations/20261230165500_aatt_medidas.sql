-- Extend accepted categories while preserving every existing payload check.
alter table public.quiz_attempts drop constraint attempt_payload;
alter table public.quiz_attempts add constraint attempt_payload check (
  jsonb_typeof(payload)='object' and payload->>'id'=id::text
  and jsonb_typeof(payload->'pregunta')='object'
  and jsonb_typeof(payload->'correccion')='object'
  and jsonb_typeof(payload->'correccion'->'diferencias')='array'
  and jsonb_typeof(payload->'respuesta')='string'
  and length(payload->>'respuesta') between 1 and 15000
  and length(payload->'pregunta'->>'texto_literal') between 1 and 15000
  and payload->>'dia' ~ '^\d{4}-\d{2}-\d{2}$'
  and payload->'pregunta'->>'tipo' in ('PT','MS','PR','SDV','BUT','CON','NT')
 );
