import {test,expect,vi} from 'vitest';
import {screen,waitFor} from '@testing-library/react';
import {act} from 'react';
test('La entrada inicia el frontend real y consulta la sesión',async()=>{
 const root=document.createElement('div');root.id='root';document.body.append(root);
 const anterior=globalThis.fetch;globalThis.fetch=vi.fn(async()=>({ok:true,json:async()=>({user:null})}));
 try{await act(async()=>{await import('../src/main.jsx');});expect(await screen.findByRole('heading',{name:/Cuidar a tu peludo/})).toBeInTheDocument();expect(globalThis.fetch).toHaveBeenCalledWith('/api/index.php?route=me',{credentials:'same-origin'});}
 finally{globalThis.fetch=anterior;root.remove();}
});
