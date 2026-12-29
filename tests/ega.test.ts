import { describe, it, expect } from 'vitest';
import { bank, attempt } from './fixtures';
import { crearCola } from '../src/core/stats';
import { completarBancoLocal, corregir, iniciales, questionKey, validarContenido } from '../src/core/text';
import type { Mode } from '../src/core/types';
const filter={procops:['1.06'],tipo:'ambas'};
const ids=Array.from({length:10},(_,i)=>i+1);
const newTypes=['SDV','BUT','CON'];
const added=bank.filter(q=>newTypes.includes(q.tipo));
describe('Anexo V · EGA',()=>{
 it('incluye únicamente los bloques elegidos, con fuente v1.2 y 24 claves distintas',()=>{
  expect(new Set(added.map(questionKey)).size).toBe(24);
  for(const [type,count,section] of [['SDV',9,'8.5.2.1'],['BUT',10,'8.5.2.2'],['CON',5,'8.5.2.3']] as const){
   const queue=crearCola(bank,[],'normal',{...filter,tipo:type});
   expect(queue).toHaveLength(count);
   expect(queue.map(q=>q.numero)).toEqual(Array.from({length:count},(_,i)=>i+1));
   for(const q of queue){
    expect(q.apartado).toBe(section);
    expect(q.version_documento).toBe('1.2 · Febrero 2025');
    expect(q.iniciales).toBe(iniciales(q.texto_literal));
    expect(corregir(q.texto_literal,q.texto_literal).exactitud).toBe(100);
   }
  }
 });
 it('mantiene los diez pasos juntos y en orden normal, rápido y aleatorio',()=>{
  const failed=attempt('2026-12-29',{correccion:corregir(added[16].texto_literal,'mal')},added[16]);
  for(const mode of ['normal','rapido','aleatorio'] as Mode[]){
   for(const random of [()=>0,()=>.99,Math.random]){
    const queue=crearCola(bank,[failed],mode,filter,Date.now(),random);
    const but=queue.filter(q=>q.tipo==='BUT');
    expect(but.map(q=>q.numero)).toEqual(ids);
    expect(queue.slice(queue.indexOf(but[0]),queue.indexOf(but[0])+10)).toEqual(but);
   }
  }
 });
 it('solo falladas mantiene el orden relativo de los pasos fallados',()=>{
  const steps=added.filter(q=>q.tipo==='BUT'&&[3,7,9].includes(q.numero)).reverse();
  const fail=steps.map(q=>attempt('2026-12-29',{correccion:corregir(q.texto_literal,'mal')},q));
  expect(crearCola(bank,fail,'falladas',{...filter,tipo:'BUT'}).map(q=>q.numero)).toEqual([3,7,9]);
 });
 it('incorpora 24 preguntas nuevas a un banco previo sin reemplazar ninguna',()=>{
  const old=bank.filter(q=>!newTypes.includes(q.tipo));
  const merged=completarBancoLocal(old,bank);
  expect(merged).toEqual([...old,...added]);
  expect(validarContenido(JSON.parse(JSON.stringify(merged)))).toEqual(merged);
 });
});
