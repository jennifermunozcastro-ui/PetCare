import {test} from 'vitest';
import assert from 'node:assert/strict';
import {casos} from './casos-logica.js';
import {datosFormulario,fechasReserva} from '../src/logica.js';
casos(test,assert);
test('Extrae datos de un formulario',()=>{const f=document.createElement('form');f.innerHTML='<input name="name" value="Max">';assert.deepEqual(datosFormulario(f),{name:'Max'});});
test('Rango de fechas por defecto',()=>assert.match(fechasReserva().min,/^\d{4}-\d{2}-\d{2}$/));
