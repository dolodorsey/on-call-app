import { useEffect,useRef } from 'react'
import type * as Leaflet from 'leaflet'
import 'leaflet/dist/leaflet.css'

export type MapPin={lat:number;lng:number;kind:'you'|'provider'|'waiting'|'active'|'off';label?:string}
const COLOR:Record<MapPin['kind'],string>={you:'#6fdcff',provider:'#3bd28f',waiting:'#ffc24b',active:'#3bd28f',off:'#7286a0'}
const text=(value:string)=>{const node=document.createElement('span');node.textContent=value;return node}

// Real map, real positions only. With onPick the person taps to place the service pin.
export default function ServiceMap({center,zoom=12,pins=[],onPick,fit=false,label='Map'}:{center:[number,number];zoom?:number;pins?:MapPin[];onPick?:(lat:number,lng:number)=>void;fit?:boolean;label?:string}){
 const box=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null),layer=useRef<Leaflet.LayerGroup|null>(null),lib=useRef<typeof Leaflet|null>(null)
 const pick=useRef(onPick);pick.current=onPick
 const latest=useRef(pins);latest.current=pins
 const fitted=useRef('')
 const draw=()=>{
  const L=lib.current;if(!L||!layer.current||!map.current)return
  layer.current.clearLayers()
  latest.current.forEach(pin=>{
   const dot=L.circleMarker([pin.lat,pin.lng],{radius:pin.kind==='off'?6:10,color:'#fff',weight:2,fillColor:COLOR[pin.kind],fillOpacity:.95}).addTo(layer.current!)
   if(pin.label)dot.bindPopup(text(pin.label))
  })
  const key=latest.current.map(p=>p.kind).join()
  if(fit&&latest.current.length>1&&fitted.current!==key){fitted.current=key;map.current.fitBounds(latest.current.map(p=>[p.lat,p.lng] as [number,number]),{padding:[36,36],maxZoom:14})}
 }
 useEffect(()=>{let gone=false
  import('leaflet').then(module=>{
   if(gone||!box.current||map.current)return
   const L=(module as any).default||module;lib.current=L
   const m:Leaflet.Map=L.map(box.current,{zoomControl:Boolean(onPick)||fit,attributionControl:true,scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView(center,zoom)
   map.current=m;m.attributionControl.setPrefix(false)
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,className:'ocn-tiles',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(m)
   layer.current=L.layerGroup().addTo(m)
   m.on('click',event=>pick.current?.(event.latlng.lat,event.latlng.lng))
   draw();setTimeout(()=>map.current?.invalidateSize(),150)
  }).catch(()=>{})
  return()=>{gone=true;map.current?.remove();map.current=null}
 },[])
 useEffect(()=>{map.current?.setView(center,Math.max(zoom,map.current.getZoom()),{animate:false})},[center[0],center[1]])
 useEffect(draw,[JSON.stringify(pins)])
 return <div ref={box} className="ocn-map" role={onPick?'application':'img'} aria-label={label}/>
}
