import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { bank,attempt } from './fixtures';
import { crearCola } from '../src/core/stats';
import { completarBancoLocal,corregir,iniciales,questionKey,validarContenido } from '../src/core/text';
import type { Mode } from '../src/core/types';
const general=["Realizar un estacionamiento defensivo adecuado para proteger la zona de intervención.","Señalizar y balizar las zonas de trabajo.","Mantener limpia la zona caliente.","Respetar las medidas de seguridad en el manejo de herramientas y materiales.","Uso continuo de gafas de protección.","Uso de mascarilla buco-nasal en el tratamiento de cristales.","Uso de protectores blandos en zonas de riesgo.","Uso del protector duro en el trabajo con herramientas."];
const nt=["Presionar el botón STOP en el cuadro de mandos. El anagrama del botón puede variar según modelos. Esto pararía el motor si los sistemas de seguridad no hubiesen actuado.","Colocar la palanca de cambios en posición PARKING o presionar el botón (P) del cuadro de mandos, para poder retirar la llave de contacto.","Retirar la llave de contacto. Alejarla al menos 5m, en el caso de llave inteligente con control remoto.","Desconectar la batería convencional 12V.","Desconectar el fusible de la batería HV (alta tensión)."];
const added=bank.filter(q=>q.procop_id==='3.01');
const filter={procops:['3.01'],tipo:'ambas'};
describe('3.01 · Medidas de seguridad de AATT',()=>{
 it('incluye literalmente las ocho generales y cinco actuaciones específicas, numeradas por bloque',()=>{
  expect(added).toHaveLength(13);
  expect(new Set(added.map(questionKey)).size).toBe(13);
  const sha=createHash('sha256').update(readFileSync('docs/medidas-seguridad-3.01.md')).digest('hex');
  for(const [type,section,texts] of [['MS','6.2',general],['NT','6.2.1',nt]] as const){
   const queue=crearCola(bank,[],'normal',{...filter,tipo:type});
   expect(queue.map(q=>q.texto_literal)).toEqual(texts);
   expect(queue.map(q=>q.numero)).toEqual(texts.map((_,i)=>i+1));
   for(const q of queue){
    expect(q.apartado).toBe(section);
    expect(q.fuente).toEqual({archivo:'docs/medidas-seguridad-3.01.md',pagina:0,sha256:sha,origen:'usuario'});
    expect(q.iniciales).toBe(iniciales(q.texto_literal));
    expect(corregir(q.texto_literal,q.texto_literal).exactitud).toBe(100);
   }
  }
  expect(crearCola(bank,[],'normal',filter).map(q=>q.texto_literal)).toEqual([...general,...nt]);
 });
 it('mantiene nuevas tecnologías en orden y contiguas en todos los modos',()=>{
  const failure=added.filter(q=>q.tipo==='NT')[3];
  const failed=attempt('2026-12-30',{correccion:corregir(failure.texto_literal,'mal')},failure);
  for(const mode of ['normal','rapido','aleatorio'] as Mode[])for(const random of [()=>0,()=>.99,Math.random]){
    const queue=crearCola(bank,[failed],mode,{procops:['1.06','3.01'],tipo:'ambas'},Date.now(),random);
    const steps=queue.filter(q=>q.tipo==='NT');
    expect(steps.map(q=>q.numero)).toEqual([1,2,3,4,5]);
    expect(queue.slice(queue.indexOf(steps[0]),queue.indexOf(steps[0])+5)).toEqual(steps);
    expect(queue.filter(q=>q.tipo==='BUT').map(q=>q.numero)).toEqual([1,2,3,4,5,6,7,8,9,10]);
  }
  const fails=added.filter(q=>q.tipo==='NT'&&[2,5].includes(q.numero)).reverse().map(q=>attempt('2026-12-30',{correccion:corregir(q.texto_literal,'mal')},q));
  expect(crearCola(bank,fails,'falladas',{...filter,tipo:'NT'}).map(q=>q.numero)).toEqual([2,5]);
 });
 it('añade las trece sin reemplazar el banco local anterior',()=>{
   const before=bank.filter(q=>q.procop_id!=='3.01');
   expect(before).toHaveLength(154);
   const merged=completarBancoLocal(before,bank);
   expect(merged).toEqual([...before,...added]);
   expect(validarContenido(JSON.parse(JSON.stringify(merged)))).toEqual(merged);
 });
});

