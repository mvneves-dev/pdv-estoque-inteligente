import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import type { EstadoPDV, Navegacao } from './lib/tipos';
import { carregarEstado, salvarEstado, validarEstado, estadoInicial, importarBackup, exportarBackup } from './lib/nucleo';
import { Sidebar } from './components/Sidebar';
import { ModalApi } from './components/ModalApi';
import FrenteCaixa from './telas/FrenteCaixa';
import Estoque from './telas/Estoque';
import HistoricoVendas from './telas/HistoricoVendas';
const RelatorioABC=lazy(()=>import('./telas/RelatorioABC'));

export default function App(){const[estado,setEstado]=useState<EstadoPDV>(carregarEstado),[pagina,setPagina]=useState<Navegacao>('caixa'),[apiOpen,setApiOpen]=useState(false),[mobileOpen,setMobileOpen]=useState(false),[toast,setToast]=useState('');const remoteSnapshot=useRef<string|null>(null);
const notificar=useCallback((mensagem:string)=>{setToast(mensagem);window.setTimeout(()=>setToast(''),3200)},[]);
useEffect(()=>{const serialized=JSON.stringify(estado);if(remoteSnapshot.current===serialized){remoteSnapshot.current=null;return}const timer=window.setTimeout(()=>salvarEstado(estado),120);return()=>window.clearTimeout(timer)},[estado]);
useEffect(()=>{const sync=(event:StorageEvent)=>{if(event.key===`app:pdv-estoque-inteligente:estado`&&event.newValue){try{const parsed:unknown=JSON.parse(event.newValue);if(validarEstado(parsed)){remoteSnapshot.current=event.newValue;setEstado(parsed)}}catch{notificar('Não foi possível sincronizar os dados desta aba.')}}};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync)},[notificar]);
const backupImport=async(file:File)=>{try{setEstado(await importarBackup(file));notificar('Backup importado.')}catch(error){notificar(error instanceof Error?error.message:'Arquivo inválido.')}};
const restore=()=>{setEstado(estadoInicial());setPagina('caixa');notificar('Dados de demonstração restaurados.')};
let content;if(pagina==='caixa')content=<FrenteCaixa produtos={estado.produtos} onCommit={setEstado} estado={estado} onNotify={notificar}/>;else if(pagina==='estoque')content=<Estoque estado={estado} onChange={setEstado} onNotify={notificar}/>;else if(pagina==='historico')content=<HistoricoVendas estado={estado} onChange={setEstado} onNotify={notificar}/>;else content=<Suspense fallback={<div className="loading-report">Carregando relatório…</div>}><RelatorioABC estado={estado} onApi={()=>setApiOpen(true)} onNotify={notificar}/></Suspense>;
return <div className="app-layout"><Sidebar active={pagina} produtos={estado.produtos} mobileOpen={mobileOpen} onNavigate={setPagina} onApi={()=>setApiOpen(true)} onRestore={restore} onExport={()=>exportarBackup(estado)} onImport={file=>void backupImport(file)} onCloseMobile={()=>setMobileOpen(false)}/><main className="main-area"><header className="mobile-topbar"><button className="mobile-menu-button" aria-label="Abrir navegação" onClick={()=>setMobileOpen(true)}><Menu size={16} strokeWidth={1.6}/></button><strong>PDV &amp; Estoque</strong><span>Operação Local-First</span></header><div className="screen-area">{content}</div></main>{apiOpen&&<ModalApi config={estado.configIA} onChange={configIA=>setEstado(current=>({...current,configIA}))} onClose={()=>setApiOpen(false)}/ >}{toast&&<div className="toast" role="status">{toast}</div>}</div>}
