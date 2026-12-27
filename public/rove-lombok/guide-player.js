
'use strict';
const $=id=>document.getElementById(id),view=$('view'),dialog=$('dialog'),main=document.querySelector('main'),audio=$('sound'),mobile=()=>matchMedia('(max-width:800px)').matches;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name]||''}</svg>`;
const btn=(a,label,cls='',val='',title='')=>`<button data-a="${a}" data-val="${esc(val)}" class="${cls}" ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''}>${label}</button>`;
const ib=(a,ic,title,cls='',val='')=>btn(a,icon(ic),`ic ${cls}`,val,title);
const wrap=(str,cls='')=>`<div class="content ${cls}">${str}</div>`;
const section=(head,html,extra='')=>`<section class="section"><div class="sectionHead"><h2>${head}</h2>${extra}</div>${html}</section>`;
const tagColor={History:'landmark',Nature:'mountain',Culture:'book-open',Food:'utensils'};
const byId=Object.fromEntries(stories.map(s=>[s.id,s])),places=PLACES.map(([name,lng,lat,type],i)=>({id:'p'+i,name,lng,lat,type})),all=[...stories,...places],records=Object.fromEntries(all.map(x=>[x.id,x]));
const km=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(m<10000?1:0).replace('.',tr('.',','))+' km';
const time=s=>Math.floor((s||0)/60)+':'+String(Math.floor((s||0)%60)).padStart(2,'0');
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('rove.'+k)??'null')??f}catch{return f}};
function save(k,v){try{localStorage.setItem('rove.'+k,JSON.stringify(v))}catch{toast(t('Changes will last for this visit only.'))}}
// Locale data is initialized before the map and first render.
// Keep geographical identifiers and route objects stable across language changes.
const lexicon = {
 "New": "Nuevas",
 "Population": "Población",
 "City by the sea": "Ciudad junto al mar",
 "Senggigi to Mataram": "De Senggigi a Mataram",
 "Across Lombok": "De costa a costa",
 "Senggigi to Kuta": "De Senggigi a Kuta",
 "To the airport": "Al aeropuerto",
 "Senggigi to Lombok Airport": "De Senggigi al aeropuerto",
 "Back": "Volver",
 "Remove bookmark": "Quitar de guardados",
 "Listen to ": "Escuchar ",
 "Rove home": "Inicio de Rove",
 "Offline guide ready": "Guía sin conexión lista",
 "Download offline guide": "Descargar guía sin conexión",
 "Settings": "Ajustes",
 "Explore": "Explorar",
 "Routes": "Rutas",
 "Stories": "Historias",
 "Saved": "Guardados",
 "Zoom in": "Acercar",
 "Zoom out": "Alejar",
 "Fit map": "Ajustar mapa",
 "Show my location": "Ver mi ubicación",
 "Where are you going?": "¿A dónde vas?",
 "Return to live guide": "Volver a la guía en vivo",
 "Start live guide": "Iniciar guía en vivo",
 "Featured drive": "Ruta destacada",
 "All routes ": "Ver rutas ",
 "Nearby stories": "Historias cercanas",
 "Picked for you": "Para ti",
 "Island stories": "Historias de la isla",
 "See all ": "Ver todo ",
 "Lombok is saved offline": "Lombok sin conexión",
 "Download Lombok": "Descargar Lombok",
 "Choose a starting point": "Elige el punto de partida",
 "Where to?": "¿A dónde vas?",
 "Reverse trip": "Invertir ruta",
 "Remove stop": "Quitar parada",
 "Add a stop": "Agregar parada",
 "Find stories along the way": "Buscar historias en la ruta",
 "Plan a drive": "Planear una ruta",
 "Recent drives": "Rutas recientes",
 "Featured drives": "Rutas destacadas",
 "Drive overview": "Resumen de la ruta",
 "Edit": "Editar",
 "Live guide": "Guía en vivo",
 "Preview": "Escuchar",
 "Along the way": "En el camino",
 "Start": "Inicio",
 "A quiet stretch": "Un tramo tranquilo",
 "No stories lie close to this route yet. The live guide will still follow you.": "Todavía no hay historias cerca de esta ruta. Puedes usar la guía en vivo durante el trayecto.",
 "Search places, food, legends…": "Busca lugares, comidas, leyendas…",
 "Clear search": "Borrar búsqueda",
 " Surprise me": " Sorpréndeme",
 "No stories found": "No encontramos historias",
 "Try “waterfalls”, “Sasak” or “sea turtles”.": "Prueba con «cascadas», «sasak» o «tortugas marinas».",
 "Clear filters": "Borrar filtros",
 "Saved stories": "Historias guardadas",
 "Keep a story for later": "Guarda una historia para después",
 "Tap the bookmark on a story to save it on this device.": "Toca el marcador de una historia para guardarla en este dispositivo.",
 "Browse stories": "Explorar historias",
 "Recently played": "Escuchadas recientemente",
 "Offline guide": "Guía sin conexión",
 "Saved on this device": "Guardado en este dispositivo",
 "Save all of Lombok": "Descargar todo Lombok",
 "Save story": "Guardar historia",
 "Audio position": "Posición del audio",
 "Playback speed": "Velocidad de reproducción",
 "Previous story": "Historia anterior",
 "Pause": "Pausar",
 "Play story": "Reproducir historia",
 "Next story": "Historia siguiente",
 "Read story": "Leer historia",
 "End preview": "Terminar recorrido",
 "Listen": "Escuchar",
 "Explore with GPS": "Explorar con GPS",
 "Plan a drive here": "Cómo llegar en auto",
 "Related stories": "Historias relacionadas",
 "Live guide options": "Opciones de la guía en vivo",
 "Checking location": "Buscando ubicación",
 "Finding your location…": "Buscando tu ubicación…",
 "Following your location": "Siguiendo tu ubicación",
 "Auto-play paused": "Reproducción en pausa",
 "End guide": "Finalizar",
 "Pause guide": "Pausar guía",
 "Resume guide": "Reanudar",
 "Nearest story": "La más cercana",
 "Nearest stories": "Historias cercanas",
 "On your route": "En tu ruta",
 "Starting point": "Punto de partida",
 "Destination": "Destino",
 "Cancel": "Cancelar",
 "Use this point": "Usar este punto",
 "Location unavailable": "Sin ubicación",
 "Paused": "En pausa",
 "Pause live guide": "Pausar guía en vivo",
 "Resume": "Reanudar",
 "Close player": "Cerrar reproductor",
 "Close": "Cerrar",
 "My location": "Mi ubicación",
 "Use your phone’s GPS": "Usar el GPS de tu celular",
 "Choose on map": "Elegir en el mapa",
 "No matching mainland places": "No hay coincidencias en la isla principal",
 "Try a nearby village or place the point on the map. Use the live guide on the Gilis.": "Busca un pueblo cercano o marca un punto en el mapa. En las islas Gili, usa la guía en vivo.",
 "Where from?": "¿De dónde sales?",
 "Search a town, hotel or landmark": "Busca un pueblo, hotel o lugar",
 "Stop": "Detener",
 "A device voice is unavailable. You can still read the follow-up.": "No se pudo usar la voz del dispositivo. Puedes leer el texto.",
 "Tap play to enable audio in this browser.": "Toca reproducir para habilitar el audio en este navegador.",
 "Audio could not load. Open the story to read it, or retry when connected.": "No se pudo cargar el audio. Abre la historia para leerla o inténtalo cuando tengas conexión.",
 "You’ve reached the end of the drive.": "Terminaste el recorrido.",
 "Location is off. Allow location for this site in Safari settings, then try again.": "Activa el permiso de ubicación de este sitio en los ajustes del navegador e inténtalo de nuevo.",
 "GPS timed out. Try again outdoors or choose a starting point.": "El GPS no responde. Vuelve a intentarlo al aire libre o elige un punto de partida.",
 "Location is unavailable. Try again outdoors or choose a place manually.": "Ubicación no disponible. Inténtalo al aire libre o elige un lugar en el mapa.",
 "This browser has no location access. Choose a place manually.": "Este navegador no tiene acceso a tu ubicación. Elige un lugar en el mapa.",
 "Finding your position…": "Buscando tu ubicación…",
 "You’re outside the Lombok map. Pick a place or preview a drive.": "Estás fuera del mapa de Lombok. Elige un lugar o escucha una ruta.",
 "Location found": "Ubicación encontrada",
 "Waiting for a GPS fix…": "Buscando señal GPS…",
 "Tap resume to continue automatic stories.": "Toca Reanudar para volver a escuchar historias automáticamente.",
 "Tap play to enable audio.": "Toca reproducir para activar el audio.",
 "Waiting for a more precise GPS signal.": "Esperando una señal GPS más precisa.",
 "Try again": "Reintentar",
 "Choose a route": "Elegir una ruta",
 "No GPS access here. Use Safari or listen to a preview.": "No hay acceso al GPS. Prueba con Safari o escucha una ruta.",
 "This guide covers Lombok and the nearby Gilis. You can preview any drive from anywhere.": "Esta guía cubre Lombok y las islas Gili cercanas. Puedes escuchar las rutas desde cualquier lugar.",
 "Guide preferences": "Preferencias de la guía",
 "Live audio guide": "Audioguía en vivo",
 "Follow your drive and hear nearby stories, even if you take another road.": "Escucha las historias cercanas durante el trayecto, incluso si cambias de ruta.",
 "As you travel through Lombok, nearby stories play automatically. No destination needed.": "Mientras recorres Lombok, escucharás historias de los lugares por los que pases. No necesitas elegir un destino.",
 "Done": "Listo",
 "Enable location & start": "Activar ubicación y empezar",
 "Listen to a drive preview": "Escuchar una ruta de ejemplo",
 "Remove audio download": "Eliminar audios en español",
 "Resume download": "Reanudar descarga",
 "Download guide": "Descargar guía",
 "Map and routes cached. Keep the app open during your trip. External links still need a connection.": "Mapa y rutas guardados. Deja la aplicación abierta durante el viaje. Para abrir enlaces externos necesitas conexión.",
 "Keep this page open to use it without a signal. This browser may need a connection to reopen the app.": "Mantén esta página abierta para usarla sin señal. Es posible que necesites conexión para volver a abrirla.",
 "Download interrupted. Reconnect and resume to keep the stories already saved.": "Se interrumpió la descarga. Cuando tengas señal, reanúdala para aprovechar lo que ya guardaste.",
 "Check your connection and available storage, then try again.": "Revisa la conexión y el espacio disponible y vuelve a intentarlo.",
 "Unable to remove audio. Try again later.": "No se pudieron eliminar los audios. Inténtalo más tarde.",
 "Story interests": "Temas de interés",
 "All topics": "Todos los temas",
 "Add to Home Screen": "Agregar a inicio",
 "iPhone and Android": "iPhone y Android",
 "About Rove": "Acerca de Rove",
 "Sources, privacy and credits": "Fuentes, privacidad y créditos",
 "Clear listening and route history": "Borrar historial de audios y rutas",
 "Saved to your stories": "Historia guardada",
 "Removed from saved stories": "Se quitó de tus guardados",
 "Waiting for your location. You can play a story from the map.": "Buscando tu ubicación. Puedes escuchar una historia desde el mapa.",
 "Recent stories and routes cleared.": "Se borró el historial de historias y rutas.",
 "Offline · Your Lombok guide is ready.": "Sin conexión · Tu guía de Lombok está lista.",
 "Offline · Browse the map and read stories. Uncached audio may need a connection.": "Sin conexión · Puedes ver el mapa y leer historias. Los audios sin descargar necesitan conexión.",
 "Changes will last for this visit only.": "Los cambios solo se conservarán durante esta visita.",
 "The Gilis are separate islands. Use the live guide there, or plan a mainland drive to a harbour.": "Las Gili son islas independientes. Usa la guía en vivo allí o planea una ruta hasta un puerto de Lombok.",
 "One point is too far from a mapped road. Pick a nearby town or try the live guide.": "Un punto está demasiado lejos de una carretera del mapa. Elige un pueblo cercano o prueba la guía en vivo.",
 "No connected road was found. Try different endpoints.": "No encontramos una carretera que conecte esos puntos. Prueba con otros lugares.",
 "Choose a different destination to start your drive.": "Elige otro destino para comenzar la ruta.",
 "The west coast": "La costa oeste",
 "Ampenan to Bangsal": "Ampenan a Bangsal",
 "Into the highlands": "Hacia la montaña",
 "Ampenan to Sembalun": "Ampenan a Sembalun",
 "Southern bays": "Bahías del sur",
 "Mawun to Gerupuk": "Mawun a Gerupuk",
 "First taste of Lombok": "Bienvenidos a Lombok",
 "Airport to Kuta": "Aeropuerto a Kuta",
 "Rinjani’s northern slopes": "Al norte del Rinjani",
 "Bangsal to Senaru": "Bangsal a Senaru",
 "The quiet southwest": "El suroeste tranquilo",
 "Lembar to Desert Point": "Lembar a Desert Point",
 "From Senggigi": "Desde Senggigi",
 "North to Bangsal": "Rumbo a Bangsal",
 "All": "Todo",
 "Nature": "Naturaleza",
 "Culture": "Cultura",
 "Food": "Comida",
 "History": "Historia",
 "City": "Ciudad",
 "Town": "Pueblo",
 "Village": "Aldea",
 "Harbour": "Puerto",
 "Resort": "Complejo turístico",
 "Beach": "Playa",
 "Waterfall": "Cascada",
 "Museum": "Museo",
 "Mall": "Centro comercial",
 "Attraction": "Lugar de interés",
 "Viewpoint": "Mirador",
 "Temple": "Templo",
 "Suburb": "Barrio",
 "Peak": "Cima",
 "Stadium": "Estadio",
 "Restaurant": "Restaurante",
 "Dive centre": "Centro de buceo",
 "Café": "Cafetería",
 "Historic site": "Sitio histórico",
 "Mosque": "Mezquita",
 "Lake": "Lago",
 "Theme park": "Parque temático",
 "Cave": "Cueva",
 "Water park": "Parque acuático",
 "Picnic area": "Zona de pícnic",
 "Locality": "Localidad",
 "Golf course": "Campo de golf",
 "Hot spring": "Aguas termales",
 "Homestay": "Casa de familia",
 "Guesthouse": "Posada",
 "Hostel": "Hostal",
 "Campsite": "Zona de camping",
 "Bungalow": "Bungaló",
 "Park": "Parque",
 "Bus station": "Terminal de buses",
 "Market": "Mercado",
 "Church": "Iglesia",
 "Nature reserve": "Reserva natural",
 "Hamlet": "Caserío",
 "Mt Rinjani": "Monte Rinjani",
 "Gili Islands": "Islas Gili",
 "B A L I   S E A": "M A R   D E   B A L I",
 "Lombok Strait": "Estrecho de Lombok",
 "Indian Ocean": "Océano Índico",
 "Lombok Airport": "Aeropuerto de Lombok"
};
const initialLocale = () => {
  const requested = new URLSearchParams(window.location?.search || '').get('lang');
  if (['en', 'es'].includes(requested)) {
    save('language', requested);
    return requested;
  }
  const preferred = read('language', navigator.language?.startsWith('es') ? 'es' : 'en');
  return preferred === 'es' ? 'es' : 'en';
};
let lang = initialLocale();
const t = key => lang === 'es' && Object.hasOwn(lexicon,key) ? lexicon[key] : key;
const tr = (english, spanish) => lang === 'es' ? spanish : english;
const englishStories = Object.fromEntries(stories.map(({id,name,title,story,more})=>[id,{name,title,story,more}]));
const englishTracks = {...TRACKS};
// These are listen-anywhere episodes. They never enter GPS, road or map data.
const features=(window.FEATURES||[]).map(s=>({...s,feature:true}));
const recordings=[...stories,...features];
for(const s of features)byId[s.id]=s;
const featureTitle=()=>tr('5-minute stories','Historias de 5 minutos');
const shortTitle=()=>tr('GPS stories','Historias con GPS');
const hasRecording=(s,l=lang)=>!s.feature||s[l]?.seconds>0&&s[l]?.bytes>0;
const featureAudio=()=>features.filter(s=>hasRecording(s));
const isSaved=s=>buffered.has(s.id);
const featureCount=()=>featureAudio().filter(isSaved).length;
const recordingSize=s=>s.feature?s[lang].bytes:ENCOUNTERS.bytes[lang][s.id];
const audioPath = (id, language=lang) => './'+(language==='es'?'audio-es':'audio')+'/'+id+'.mp3';
const languageName = () => tr('English','Español');
function applyLanguage(){
  for(const s of stories)Object.assign(s,lang==='es'?ES_STORIES[s.id]:englishStories[s.id]);
  Object.assign(TRACKS,lang==='es'?ES_TRACKS:englishTracks);
  for(const s of features){
    const content=s[lang];
    Object.assign(s,{name:featureTitle(),title:content.title,teaser:content.teaser,parts:content.parts,starts:content.starts||[]});
    TRACKS[s.id]=content.seconds||0
  }
  if(document.documentElement)document.documentElement.lang=lang;
  document.title=tr('Rove · Lombok audio guide','Rove · Audioguía de Lombok');
  for(const [id,en,es] of [
    ['map','Interactive map of Lombok','Mapa interactivo de Lombok'],
    ['canvas','Drag to explore, pinch or use the zoom controls','Arrastra para explorar y usa dos dedos o los botones para acercar el mapa'],
    ['grip','Resize guide panel','Cambiar tamaño del panel'],
    ['view','Guide','Guía'],['nav','Main menu','Menú principal']
  ])document.getElementById(id)?.setAttribute('aria-label',tr(en,es));
}
applyLanguage();
const spanishConcepts={
 'tortuga':'turtle','tortugas':'sea turtles','tortugas de mar':'sea turtles','tortugas marinas':'sea turtles','tortuga marina':'sea turtles',
 'comida picante':'spicy food','cocina picante':'spicy food','picante':'spicy','comida':'food','comida local':'local food','comida callejera':'street food','que comer':'things to eat','pollo':'chicken','pollo asado':'grilled chicken','pescado':'fish','mariscos':'seafood','aji':'chili','cafe':'coffee','frutas':'fruits',
 'olas':'waves','surfear':'surfing','donde surfear':'where to surf','playas para surfear':'surf beaches','buceo':'diving','esnorquel':'snorkelling','snorkel':'snorkeling','nadar':'swimming','mar':'sea','oceanos':'ocean','oceano':'ocean','arte submarino':'underwater art','vida marina':'marine life','arrecife':'reef','arrecifes':'reefs','corales':'coral','barcos':'boats','islas':'islands','isla':'island','islas gili':'gili islands',
 'playa':'beach','playas':'beaches','playa rosa':'pink beach','playa rosada':'pink beach','arena rosada':'pink sand','arena blanca':'white sand','atardecer':'sunset','puesta de sol':'sunset','amanecer':'sunrise','bahia':'bay','costa oeste':'west coast','costa norte':'north coast','costa sur':'south coast','costa':'coast',
 'volcan':'volcano','volcanes':'volcano','volcan rinjani':'mount rinjani','montana':'mountain','montanas':'mountains','naturaleza':'nature','senderismo':'trekking','caminatas':'walks','bosque':'forest','selva':'jungle','manglares':'mangroves','cascada':'waterfall','cascadas':'waterfalls','cataratas':'waterfalls','arroz':'rice','arrozales':'rice fields','cultivos':'farming','terrazas de arroz':'rice terraces','animales':'animals','fauna':'wildlife','lagos':'lake','pesca':'fishing',
 'templo':'temple','templos':'temples','mezquita':'mosque','mezquitas':'mosque','religion':'religion','artesanos':'artisans','artesanias':'crafts','ceramica':'pottery','tejidos':'weaving','tejido':'weaving','textiles':'textiles','danza':'dance','historia':'history','leyenda':'legend','leyendas':'legends','cuentos':'tales','cultura':'culture','cultura sasak':'sasak culture','tradiciones':'traditions','pueblos':'villages','aldeas':'villages','princesa':'princess','museo':'museum','puerto':'harbour','aeropuerto':'airport','mercado':'market','mercados':'markets','motos':'motorbikes','circuito':'circuit','carreras':'racing','lugares para visitar':'places to visit','que hacer':'things to do','familia':'family','ninos':'children','aventura':'adventure'
};
function languagePanel(){
 const option=(id,label,subtitle)=>`<button data-a="setLang" data-val="${id}" lang="${id}" aria-pressed="${lang===id}" class="languageOption"><span class="languageBadge">${id.toUpperCase()}</span><span class="grow"><b>${label}</b><small>${subtitle}</small></span>${lang===id?icon('circle-check'):''}</button>`;
 modal(tr('Language · Idioma','Idioma · Language'),`<div class="col">${option('es','Español','Texto y narración en español')}${option('en','English','English text and narration')}<p class="note">${tr('Your routes and saved stories stay with you. Download each language separately for offline listening.','Tus rutas y tus historias guardadas se conservan. Descarga cada idioma por separado para escuchar sin conexión.')}</p></div>`)
}
function setLanguage(next){
 if(!['en','es'].includes(next))return;
 if(next===lang){save('language',lang);closeModal();return}
 if(downloading){
  closeModal();offlinePanel();
  const warning=document.createElement('p');warning.className='hint';
  warning.textContent=tr('Finish this download before changing languages.','Espera a que termine la descarga antes de cambiar de idioma.');
  $('offlineStatus').before(warning);return
 }
 const resume=playing&&!!selected,wasOpen=$('readStory')?.open,moreOpen=$('readMore')?.open;
 const y=view.scrollTop;
 rememberPosition(true);
 closeModal();endMore();cancelAdvance();audio.pause();playing=false;
 clearTimeout(timeout);$('snack').textContent='';
 lang=next;save('language',next);
 if(liveError){const previous=Object.entries(lexicon).find(([a,b])=>a===liveError||b===liveError);if(previous)liveError=t(previous[0])}
 try{
   const url=new URL(location.href);
   if(url.searchParams.has('lang')){url.searchParams.set('lang',lang);history.replaceState(history.state,'',url)}
 }catch{}
 applyLanguage();
 for(const [,blob] of buffered)if(blob)URL.revokeObjectURL(blob);pack=stories;
 buffered=new Map();caching=null;progress=0;offline=false;downloadError='';blockedAuto=false;
 if(selected?.feature&&(savedFeatureQueue||navigator.onLine===false||!hasRecording(selected))){stop()}
 else if(selected)loadTrack(selected);
 render({keepMap:true,keepSize:true,scroll:y});
 if(wasOpen&&$('readStory'))$('readStory').open=true;
 if(moreOpen&&$('readMore'))$('readMore').open=true;
 if(page==='browse')MapView.showOnly(new Set(results(q,filter).map(s=>s.id)));
 MapView.redraw();
 if(resume&&selected&&!(tracking&&savedOnly)&&(!selected.feature||navigator.onLine!==false))play(selected,playKind,true);
 bootOffline();
}


const MapView=mapController();
let page='home',tab='home',active=null,backPage='home',route=null,from=null,to=null,via=[],preset=-1,pickMode='',pickBack='',collapsed=false,filter='All',q='',saved=read('saved',[]),historyIds=read('recent',[]),speed=read('speed',1),recentTrips=read('trips',[]);
let selected=null,playing=false,list=[],playlist=false,loopThrough=false,playKind='story',timer=0,job=0,moreSpeaking=false;
let gps=null,gpsTime=0,tracking=false,watchId=null,heard=new Set(),liveRoute=null,auto=true,liveError='',lastVoice=0,lock=null,offline=false,progress=0,downloading=false;
let timeout,prevPageScroll=0,blockedAuto=false;
const samples=[
  {name:'The west coast',art:0,keys:['ampenan','senggigi','bangsal'],desc:'Ampenan to Bangsal'},
  {name:'Into the highlands',art:1,keys:['ampenan','narmada','tetebatu','sembalun'],desc:'Ampenan to Sembalun'},
  {name:'Southern bays',art:2,keys:['mawun','kuta','gerupuk'],desc:'Mawun to Gerupuk'},
  {name:'First taste of Lombok',art:2,keys:['airport','kuta'],desc:'Airport to Kuta'},
  {name:'Rinjani’s northern slopes',art:1,keys:['bangsal','senaru'],desc:'Bangsal to Senaru'},
  {name:'The quiet southwest',art:0,keys:['lembar','sekotong','bangko-bangko'],desc:'Lembar to Desert Point'},
  {name:'From Senggigi',art:0,keys:['senggigi','bangsal'],desc:'North to Bangsal'},
  {name:'City by the sea',art:0,keys:['senggigi','mataram-city'],desc:'Senggigi to Mataram'},
  {name:'Across Lombok',art:2,keys:['senggigi','kuta'],desc:'Senggigi to Kuta'},
  {name:'To the airport',art:1,keys:['senggigi','airport'],desc:'Senggigi to Lombok Airport'}
];
function sample(i){let obj=samples[i];if(!obj.data)obj.data=Nav.route(obj.keys.map(id=>byId[id]));return obj.data}
const fmtTitle=s=>s.name.replace('Karang Taliwang, Mataram','Karang Taliwang').replace('West Nusa Tenggara Museum','West Nusa Tenggara Museum');
const normalize=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const fresh = new Set(ENCOUNTERS.stories);
let bigger=read('largeType',false);
function fontSize(){
 if(document.documentElement)document.documentElement.className=bigger?'larger':''
}
fontSize();
const topicName=k=>k==='New'?tr('Short stories','Historias breves'):k==='Downloaded'?tr('Downloaded','Descargadas'):t(k);
const inTopic=(s,topic)=>topic==='All'||(topic==='Downloaded'&&buffered.has(s.id))||s.category===topic||(topic==='New'&&fresh.has(s))||(topic==='Population'&&!!s.population);
function people(s){
 if(!s.population)return '';
 const [count,year,en,es]=s.population;
 const n=count.toLocaleString(tr('en-US','es-CO'));
 return tr(en+' · '+n+' residents · '+year,es+' · '+n+' habitantes · '+year)
}
function similar(s){
  if(s.feature)return featureAudio().filter(x=>x!==s).slice(0,3);
  function cos(a,b){let d=0,l=0,m=0;for(let i=0;i<a.length;i++){d+=a[i]*b[i];l+=a[i]**2;m+=b[i]**2}return d/Math.sqrt(l*m)}
  // Use semantic matches when available, and location and subject for every story.
  function related(x){
    const km=Nav.dist(Nav.xy(s),Nav.xy(x))/1000;
    const topic=s.category===x.category ? .17:0;
    const local=.48/(1+km/6);
    const population=s.population&&x.population ? .19:0;
    const semantic=VECTORS[s.id]&&VECTORS[x.id]?cos(VECTORS[s.id],VECTORS[x.id]):0;
    return Math.max(semantic,topic+local+population)
  }
  return stories.filter(x=>x!==s).map(x=>[x,related(x)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0])
}
function results(query,cat='All'){
  const term=normalize(query),pool=stories.filter(s=>inTopic(s,cat));
  if(!term)return pool;
  const words=term.split(' '),concept=spanishConcepts[term]||term, keys=Object.hasOwn(QUERY_SCORES,concept)?[concept]:words.map(w=>spanishConcepts[w]||w).filter(w=>Object.hasOwn(QUERY_SCORES,w)&&w.length>2);
  return pool.map(s=>{
    const name=normalize(s.name),match=normalize([s.title,t(s.category),s.story,englishStories[s.id].name,ES_STORIES[s.id].name,
      s.population?'population residents inhabitants población habitantes personas '+people(s):'',
      !QUERY_IDS.includes(s.id)?[englishStories[s.id].title,ES_STORIES[s.id].title,englishStories[s.id].story,ES_STORIES[s.id].story].join(' '):''].join(' '));
    const index=QUERY_IDS.indexOf(s.id);
    const score=index<0?0:keys.reduce((a,k)=>a+QUERY_SCORES[k][index],0)/(127*(keys.length||1));
    const boost=(name.includes(term)||normalize(englishStories[s.id].name).includes(term)||normalize(ES_STORIES[s.id].name).includes(term))?4:normalize(s.title).includes(term)?3:match.includes(term)&&term.length>=3?2:words.every(w=>match.includes(w)&&w.length>2)?1:term.length>2&&normalize(s.more).includes(term) ? .32:0;
    return {s,score:score+boost}
  }).filter(e=>e.score>=.30).sort((a,b)=>b.score-a.score).map(x=>x.s);
}
function toast(msg,length=3600){$('snack').textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>$('snack').textContent='',length)}
function topbar(label,end=''){return `<div class="topbar">${ib('back','chevron-left',t('Back'))}<h2>${esc(label)}</h2>${end||'<span class="spacer"></span>'}</div>`}
function big(title,sub=''){return `<div class="bigHead"><h1>${esc(title)}</h1>${sub?'<p>'+esc(sub)+'</p>':''}</div>`}
function art(s){return `<img loading="lazy" decoding="async" src="art/${s.art}.webp" alt="">`}
function driveCard(i){
  const s=samples[i],r=sample(i);
  return `<div class="drive"><img loading="lazy" decoding="async" src="art/cover${s.art}.webp" alt="">
  ${btn('sample',`<strong>${t(s.name)}</strong><span class="sub">${t(s.desc)} · ${r.stops.length} ${tr("stories","historias")}</span>`,'driveMain',i)}
  ${ib('demo','play',tr('Play '+s.name+' preview','Escuchar «'+t(s.name)+'»'),'playIcon',i)}</div>`
}
const displayOrder=['senggigi','senggigi-drums','setangi','senggigi-village','mangsit','mataram-city','kerandangan','sade','gili-meno','kuta','tetebatu','batu-bolong','nipah','sembalun','taliwang','airport','ampenan','bangsal','praya','gili-trawangan','islamic-center','aik-berik','sukarara','gerupuk','senggigi'];
const ordered=[...new Set(displayOrder.map(id=>byId[id]).concat(stories))];
const distance=s=>gps?Nav.dist(gps,Nav.xy(s)):Infinity;
const nearby=()=>stories.slice().sort((a,b)=>distance(a)-distance(b));
function storyRow(s,sub='',right='playOne'){
  if(s.feature)return featureRow(s,right==='remove');
  let now=selected===s&&playing;
  return `<div class="story">${btn('story',`<span class="pic">${art(s)}<span class="flag">${time(Math.round(TRACKS[s.id]))}</span></span><span class="grow"><b>${esc(fmtTitle(s))}</b><small>${esc(sub||s.title)}</small></span>`,'storyBtn',s.id)}
  ${right==='remove'?ib('save','bookmark',t('Remove bookmark'),'savedIcon',s.id):ib(right,now?'pause':'play',now?t('Pause'):t('Listen to ')+s.name,now?'playIcon playing':'playIcon',s.id)}</div>`
}
function rows(items,options={}){return `<div class="tiles">${items.map(s=>storyRow(s,options.distance?tr(km(distance(s))+' away','A '+km(distance(s)))+' · '+t(s.category):options.population?people(s):'',options.remove?'remove':'playOne')).join('')}</div>`}
function empty(ic,label,msg,button=''){return `<div class="empty">${icon(ic)}<h3>${esc(label)}</h3><p class="note">${esc(msg)}</p>${button}</div>`}
function setting(a,ic,name,sub='',val='',extra=''){
  return btn(a,`<span class="ic">${icon(ic)}</span><span class="grow"><b>${esc(name)}</b>${sub?'<small>'+esc(sub)+'</small>':''}</span>${icon('chevron-right')}`,'setting '+extra,val)
}
function searchbar(id,placeholder,value=''){return `<label class="search">${icon('search')}<input type="search" autocomplete="off" spellcheck="false" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" id="${id}" value="${esc(value)}"></label>`}

function filters(){
 const label=tr('Choose a topic','Elige un tema');
 return `<label class="topics"><span>${label}</span><select id="topics">${['All','New','Downloaded','Population','Nature','Culture','Food','History'].map(f=>`<option value="${f}" ${filter===f?'selected':''}>${topicName(f)}</option>`).join('')}</select></label>`
}
function head(){
 const fontLabel=bigger?tr('Standard text size','Tamaño de texto normal'):tr('Larger text','Aumentar el texto');
 $('head').innerHTML=`<button class="brand" data-a="home" aria-label="${t("Rove home")}"><img src="logo.svg" alt=""><strong>Rove</strong><span class="region">Lombok</span></button><div class="row tools">${btn('textSize',bigger?'A−':'A+','ic typeBtn','',fontLabel)}${btn('language',icon('globe')+'<span>'+languageName()+'</span>','ic langBtn','',tr('Language · Español','Idioma · English'))}${ib('settings','sliders-horizontal',t('Settings'))}</div>`;
}
function nav(){
 $('nav').innerHTML=[['home','compass',tr('Home','Inicio')],['plan','route',t('Routes')],['browse','headphones',t('Stories')],['bookmarks','bookmark',t('Saved')]].map(([p,ic,t])=>btn(p,icon(ic)+t,p===tab?'active':'').replace('<button ',p===tab?'<button aria-current="page" ':'<button ')).join('');
 $('mapTools').innerHTML=(page==='pick'?'<div class="mapPick"></div>':'')+`<div class="rightControls"><div class="zoomBlock">${ib('plus','plus',t('Zoom in'))}${ib('minus','minus',t('Zoom out'))}</div>${ib('fit','scan',t('Fit map'))}${ib('here','locate-fixed',t('Show my location'))}</div>`;
}

let featureBack='home',savedFeaturesOnly=false,savedFeatureQueue=false;
function featureLink(){
 return features.length?setting('features','headphones',featureTitle(),tr('Explore Lombok’s culture and history without GPS','Conoce la cultura y la historia de Lombok sin GPS'),'','featureLink'):''
}
function featureRow(s,remove=false){
 const savedHere=isSaved(s),available=hasRecording(s),now=selected===s&&playing;
 const timing=available?time(Math.round(TRACKS[s.id])):tr('Read only','Solo lectura');
 const at=resumePosition(s);
 const listen=available&&(navigator.onLine!==false||savedHere);
 const status=savedHere?tr('Downloaded','Descargada'):navigator.onLine===false?tr('Needs internet','Requiere conexión'):available?packSize([s]):'';
 const action=remove?ib('save','bookmark',t('Remove bookmark'),'savedIcon',s.id):
   listen?ib('playFeature',now?'pause':'play',now?t('Pause'):t('Listen to ')+s.title,now?'playIcon playing':'playIcon',s.id):'';
 return `<article class="featureItem">
  <div class="story">
    ${btn('story',`<span class="pic">${art(s)}</span><span class="grow"><b>${esc(s.title)}</b><small class="featureTime">${timing}${at?' · '+tr('Resume at ','Seguir desde ')+time(at):''}</small></span>`,'storyBtn',s.id)}
    ${action}
  </div>
  <p>${esc(s.teaser)}</p>
  <div class="featureActions">
    ${btn('story',icon('book-open')+tr('Open','Abrir'),'textBtn',s.id)}
    ${available&&!listen?`<span class="note">${status}</span>`:available?btn('saveFeature',icon(savedHere?'circle-check':'download')+(savedHere?status:tr('Save','Descargar')+' · '+status),'textBtn',s.id,tr('Download options for ','Descargas de ')+s.title):''}
  </div></article>`
}
const canQueueFeature=s=>hasRecording(s)&&(!savedFeatureQueue&&navigator.onLine!==false||isSaved(s));
const playableFeatures=()=>featureAudio().filter(s=>!savedFeaturesOnly&&navigator.onLine!==false||isSaved(s));
function featuresPage(){
 const available=featureAudio(),queue=playableFeatures();
 const shown=savedFeaturesOnly?available.filter(isSaved):features;
 const count=shown.filter(s=>hasRecording(s)).length,onlyText=shown.length-count;
 const total=time(Math.round(queue.reduce((n,s)=>n+TRACKS[s.id],0)));
 const limited=queue.length<available.length||savedFeaturesOnly;
 const toggleSaved=featureCount()||savedFeaturesOnly?btn('filterFeatures',icon(savedFeaturesOnly?'list':'circle-check')+(savedFeaturesOnly?tr('Show all stories','Ver todas las historias'):tr('Downloaded only','Solo descargadas')+' · '+featureCount()),'textBtn'):'';
 return wrap(`${topbar('Lombok')}
  ${big(featureTitle(),tr('Listen anywhere. No location needed.','Escucha donde quieras, sin activar tu ubicación.'))}
  ${tracking?`<p class="hint">${tr('Starting a story ends the live guide.','Al reproducir una historia se cierra la guía en vivo.')}</p>`:''}
  ${queue.length?btn('playFeatures',icon('play')+(limited?tr('Play downloaded','Escuchar descargadas'):tr('Play all','Escuchar todo'))+' · '+total,'primary listenAll'):''}
  ${!savedFeaturesOnly&&available.length?saveChoice('saveFeatures',available,tr('Download all','Descargar todas')):''}
  <div class="row spread featuresCount"><strong>${count} ${count===1?tr('story','historia'):tr('stories','historias')}${onlyText?tr(' + '+onlyText+' to read',' + '+onlyText+' para leer'):''}</strong>${toggleSaved}</div>
  ${shown.length?shown.map(s=>featureRow(s)).join(''):`<p class="hint">${tr('No downloads in this language yet.','Aún no tienes descargas en este idioma.')}</p>`}
  `,'featuresContent')
}
function featurePlayer(s){
 const queued=loopThrough&&list.includes(s),pos=list.indexOf(s);
 const heading=queued?tr('Playlist','Lista')+' · '+(pos+1)+tr(' of ',' de ')+list.length:featureTitle();
 const available=hasRecording(s),canListen=available&&(navigator.onLine!==false||isSaved(s));
 const chapter=(i)=>canListen&&Number.isFinite(s.starts[i])?btn('featureChapter',icon('play')+tr('Part ','Parte ')+(i+1)+' · '+time(s.starts[i]),'chapterBtn',i):'';
 return wrap(`${topbar(heading,saveButton(s))}
  <img class="titleArt" decoding="async" src="art/${s.art}.webp" alt="">
  <h1 class="trackTitle">${esc(s.title)}</h1>
  ${canListen?trackControls(s):`<p class="hint">${available?tr('Connect to play this story or read it below.','Conéctate para escuchar esta historia o léela aquí.'):tr('Read this story below.','Lee esta historia aquí.')}</p>`}
  ${queued?btn('exitFeatures',tr('End playlist','Terminar lista'),'secondary'):''}
  <div id="featureDownload">${available?saveChoice('saveFeature', [s],tr('Save this story','Descargar esta historia'),s.id):''}</div>
  <details id="readStory" ${canListen?'':'open'}><summary>${tr('Read the story','Leer la historia')} ${icon('chevron-down')}</summary>
   ${s.parts.map((p,i)=>`${chapter(i)}<p>${esc(p)}</p>`).join('')}
  </details>
  <details id="readMore"><summary>${tr('Sources','Fuentes')} ${icon('chevron-down')}</summary>
   ${s.sources.map(x=>`<a class="sourceLink" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.label)} ${icon('external-link')}</a>`).join('')}
  </details>
  ${canListen?`<a class="sourceLink exportAudio" href="${audioPath(s.id)}" download="Rove - ${esc(s.title)} (${lang}).mp3">${tr('Save MP3 to Files','Guardar MP3 en Archivos')} ${icon('download')}</a>`:''}
  ${btn('features',icon('list')+tr('All 5-minute stories','Todas las historias de 5 minutos'),'secondary')}
  `,'featurePlayer')
}
function homePage(){
 let choice=gps?nearby().slice(0,5):ordered.slice(0,5);
 if(!gps&&saved.length)choice=[...new Set(saved.slice(0,2).map(k=>byId[k]).filter(Boolean).flatMap(similar).filter(s=>!saved.includes(s.id)).concat(choice))].slice(0,5);
 const unavailable=navigator.onLine===false;
 return wrap(`${big(tr('Explore Lombok','Explora Lombok'))}
 <div class="welcome">
 ${setting(tracking?'livePage':'live','audio-lines',tracking?t('Return to live guide'):t('Start live guide'),tr('Hear stories as you pass each place','Escucha historias al pasar por cada lugar'),'','startGuide')}
 ${featureLink()}
 ${unavailable&&progress?setting('playSaved','play',tr('Listen offline','Escuchar sin conexión'),gpsCount()):setting('playNew','play',tr('Listen now','Escuchar ahora'),tr(fresh.size+' short stories from Senggigi',fresh.size+' historias breves desde Senggigi'),'','startList')}
 ${setting('plan','route',tr('Choose a drive','Elegir mi ruta'),tr('Pick a route or enter a destination','Elige una ruta o escribe tu destino'))}
 ${setting('offline','download',tr('Downloads','Descargas'),downloadCount(),'','downloads')}
 </div>
 ${section(t('Featured drive'),driveCard(6),btn('plan',t('All routes ')+icon('chevron-right'),'textBtn'))}
 ${btn('destination',icon('search')+t('Where are you going?')+`<span class="right">${icon('route')}</span>`,'search')}
 ${section(gps?t('Nearby stories'):saved.length?t('Picked for you'):t('Island stories'),rows(choice,{distance:!!gps}),btn('browse',t('See all ')+icon('chevron-right'),'textBtn'))}
 `,'homeContent')
}

function pointName(v){
 if(!v.locationKind)return v.name;
 if(v.locationKind==='gps')return t("My location");
 const kind={from:tr('Pinned start','Inicio'),via:tr('Pinned stop','Parada'),to:tr('Pinned destination','Destino')};
 return `${kind[v.locationKind]} · ${Math.abs(v.lat).toFixed(3)}° S, ${v.lng.toFixed(3)}° E`
}
function routeForm(){
  const field=(val,field,ic,def,cl)=>btn('place',icon(ic)+`<span class="cut ${val?'':'placeholder'}">${esc(val?pointName(val):def)}</span>`,cl,field);
  return `<div class="routeForm">${field(from,'from','circle-dot',t('Choose a starting point'),'start')}${field(to,'to','map-pin',t('Where to?'),'end')}${ib('swap','arrow-down-up',t('Reverse trip'))}</div>`
}
function renderPlan(){
  let controls=routeForm()+via.map((v,i)=>`<div class="row spread"><span class="note cut">${tr("Via","Vía")} ${esc(pointName(v))}</span>${ib('removeVia','x',t('Remove stop'),'sm',i)}</div>`).join('')+(via.length<2?btn('place',icon('plus')+t('Add a stop'),'textBtn','via'):'')+btn('calculate',icon('route')+t('Find stories along the way'),'primary liveCTA');
  let recent=recentTrips.filter(ids=>ids.every(id=>records[id])).slice(0,3);
  return wrap(`${big(t('Plan a drive'))}${controls}<div id="planFeedback"></div>
   ${recent.length?section(t('Recent drives'),recent.map(([a,b])=>setting('recentTrip','history',records[a].name,`${tr("To","Hasta")} ${records[b].name}`,a+'|'+b)).join('')):''}
   ${section(t('Featured drives'),[6,7,8,9,0,1,2,3,4,5].map(i=>driveCard(i)).join(''))}`)
}
function tripStats(r){return `<div class="routeInfo"><span>${icon('route')}~${km(r.total)}</span><span>${icon('headphones')}${r.stops.length} ${r.stops.length===1?tr('story','historia'):tr('stories','historias')}</span><span>${icon('clock-3')}${time(Math.round(r.stops.reduce((t,v)=>t+TRACKS[v.s.id],0)))} ${tr("audio","de audio")}</span></div>`}
function mapsLink(r){
  const end=r.waypoints.at(-1),f=r.waypoints[0],wps=r.waypoints.slice(1,-1).map(p=>p.lat+','+p.lng).join('|'),url='https://www.google.com/maps/dir/?api=1&origin='+f.lat+','+f.lng+'&destination='+end.lat+','+end.lng+'&travelmode=driving'+(wps?'&waypoints='+encodeURIComponent(wps):'');
  return `<div class="inlineLinks"><a target="_blank" rel="noopener" href="${esc(url)}">Google Maps ${icon('external-link')}</a><a target="_blank" rel="noopener" href="https://waze.com/ul?ll=${end.lat}%2C${end.lng}&amp;navigate=yes">Waze ${icon('external-link')}</a></div>`
}
function tripPage(){
  const r=route,s=samples[preset];
  return wrap(`${topbar(t('Drive overview'),btn('editTrip',t('Edit'),'textBtn'))}
    ${s?`<img class="routeBanner" src="art/cover${s.art}.webp" alt="">`:''}
    <h1 class="trackTitle">${s?t(s.name):esc(pointName(r.waypoints[0]))+tr(' to ',' a ')+esc(pointName(r.waypoints.at(-1)))}</h1>
    ${s?`<p class="note">${esc(r.waypoints.map(p=>pointName(p)).join(' · '))}</p>`:''}
    ${tripStats(r)}
    <div class="pair">${btn('liveTrip',icon('navigation')+t('Live guide'),'primary')}${r.stops.length?btn('preview',icon('play')+t('Preview'),'secondary'):''}</div>
    ${r.stops.length?saveChoice('saveTrip',r.stops.map(x=>x.s),tr('Save this drive','Descargar esta ruta')):''}
    ${r.remote?`<div class="hint">${tr("One endpoint is over 650 m from a mapped road. The route is approximate.","Uno de los puntos queda a más de 650 m de una carretera del mapa. La ruta es aproximada.")}</div>`:''}
    ${r.stops.length?section(t('Along the way'),r.stops.map(({s,at},i)=>storyRow(s,`${i===0&&at<300?t('Start'):km(at)} · ${s.title}`,'playTrip')).join('')):empty('headphones',t('A quiet stretch'),t('No stories lie close to this route yet. The live guide will still follow you.'))}
    <p class="note">${tr("This is a guide to nearby stories. For directions, open a navigation app. Waze uses only the destination and may choose a different route.","Esta guía te muestra historias cercanas. Para las indicaciones, abre una app de navegación. Waze solo recibe el destino y puede elegir otra ruta.")}</p>${mapsLink(r)}`)
}
function browsePage(){return wrap(`${big(t('Island stories'))}${featureLink()}${searchbar('searchStories',t('Search places, food, legends…'),q)}<div style="margin:10px 0">${filters()}</div><div id="storyResults">${browseList()}</div>`)}
function collectionItems(){
  if(q||filter==='New'||filter==='Population')return results(q,filter);
  return ordered.filter(s=>inTopic(s,filter))
}
function browseList(){
  let res=collectionItems();
  const duration=time(Math.round(res.reduce((n,s)=>n+TRACKS[s.id],0)));
  const actions=res.length>1?btn('playList',icon('play')+tr('Play all','Escuchar todo')+' · '+duration,'secondary listenAll'):'';
  const clear=q?btn('resetSearch',t('Clear search'),'textBtn'):btn('shuffle',icon('shuffle')+t(' Surprise me'),'textBtn');
  return res.length?`<div class="sectionHead"><span class="small">${res.length} ${res.length===1?tr('story','historia'):tr('stories','historias')}</span>${clear}</div>${actions}${filter!=='Downloaded'?saveChoice('saveList',res,tr('Save these stories','Descargar estas historias')):''}${rows(res,{population:filter==='Population'})}`:empty('search',t('No stories found'),t('Try “waterfalls”, “Sasak” or “sea turtles”.'),btn('resetSearch',t('Clear filters'),'secondary'))
}
function savedPage(){
 const fav=saved.map(id=>byId[id]).filter(Boolean),recent=historyIds.map(id=>byId[id]).filter(Boolean);
 return wrap(`${big(t('Saved stories'))}${setting('offline','download',tr('Downloads','Descargas'),downloadCount(),'','downloads')}${progress?setting('filter','headphones',shortTitle(),tr(progress+' downloaded',progress+' descargadas'),'Downloaded'):''}${featureCount()?setting('savedFeatures','library',featureTitle(),tr(featureCount()+' downloaded',featureCount()+' descargadas')):''}${fav.length?rows(fav,{remove:true}):empty('bookmark',t('Keep a story for later'),t('Tap the bookmark on a story to save it on this device.'),btn('browse',t('Browse stories'),'secondary'))}${recent.length?section(t('Recently played'),rows(recent.slice(0,5))):''}`)
}
function saveButton(s){return ib('save','bookmark',saved.includes(s.id)?t('Remove bookmark'):t('Save story'),saved.includes(s.id)?'savedIcon':'',s.id)}
function playLabel(on){return icon(on?'pause':'play')+tr(on?'Pause':'Play',on?'Pausa':'Escuchar')}
function trackControls(s){
  const live=selected===s;
  const duration=live&&Number.isFinite(audio.duration)?audio.duration:TRACKS[s.id];
  const pos=live?(pendingSeek??audio.currentTime??0):resumePosition(s);
  return `<div class="transport"><input id="seek" aria-label="${t("Audio position")}" class="seek" type="range" min="0" step=".1" max="${duration}" value="${pos}" style="--pct:${100*pos/duration}%"><div class="seekTimes"><span id="elapsed">${time(pos)}</span><span id="duration">${time(Math.round(duration))}</span></div>
  <div class="playRow">
  ${btn('prev',icon('skip-back')+tr('Previous','Anterior'),'skipBtn')}
  ${btn('playActive',playLabel(live&&playing),'bigPlay playIcon')}
  ${btn('next',icon('skip-forward')+tr('Next','Siguiente'),'skipBtn')}</div>
  <div class="playerExtras">${btn('speed',tr('Speed','Velocidad')+` <b class="speed">${speed}×</b>`,'textBtn') }${btn('showText',icon('book-open')+t('Read story'),'textBtn')}</div></div>`
}

function storyPage(){
 const s=active;
 if(s.feature)return featurePlayer(s);
 const queue=loopThrough&&list.includes(s);
 return wrap(`${topbar(queue?`${playlist?tr('Playlist','Lista'):tr('Drive preview','Recorrido')} · ${list.indexOf(s)+1} ${tr('of','de')} ${list.length}`:t(s.category),saveButton(s))}
  <img class="titleArt" src="art/${s.art}.webp" alt="" style="object-position:center 51%">
  <div class="meta">${icon('map-pin')}${esc(s.name)}${gps?tr(' · '+km(distance(s))+' away',' · A '+km(distance(s))):''}</div>
  <h1 class="trackTitle">${esc(s.title)}</h1>
  ${s.population?'<div class="population">'+esc(people(s))+'</div>':''}
  ${trackControls(s)}
  ${queue?btn('exitPreview',playlist?tr('End playlist','Terminar lista'):t('End preview'),'secondary'):''}
  <details id="readStory"><summary>${tr("Read the story","Leer la historia")} ${icon('chevron-down')}</summary><p>${esc(s.story)}</p><p><a href="${esc(s.source)}" target="_blank" rel="noopener">${tr("Source","Fuente")} · ${esc(new URL(s.source).hostname.replace('www.',''))} ${icon('external-link')}</a></p></details>
  <details id="readMore"><summary>${tr("Tell me more","Cuéntame más")} ${icon('chevron-down')}</summary><p>${esc(s.more)}</p><div class="row spread">${'speechSynthesis' in window?btn('moreAudio',icon('volume-2')+t('Listen'),'textBtn'):''}<a target="_blank" rel="noopener" href="${esc(s.source)}">${tr("Source","Fuente")}</a></div></details>
  ${s.island?btn('live',icon('audio-lines')+t('Explore with GPS'),'secondary'):btn('toThis',icon('route')+t('Plan a drive here'),'secondary',s.id)}
  ${section(t('Related stories'),rows(similar(s)))}`)
}
function livePage(){
 const candidates=gps?liveChoices().slice(0,4):liveRoute?liveRoute.stops.map(v=>v.s).filter(canPlayLive).slice(0,5):[];
 return wrap(`${topbar(t('Live guide'),ib('prefs','settings-2',t('Live guide options')))}<div class="row spread"><span class="liveStatus" id="liveStatus">${liveError?t('Checking location'):!gps?t('Finding your location…'):auto?t('Following your location'):t('Auto-play paused')}</span>${btn('end',t('End guide'),'textBtn')}</div>
 <div id="locationInfo" class="note"></div>
 <div id="liveNow">${liveNow()}</div>
 <div class="pair">${btn('auto',icon(auto?'pause':'play')+(auto?t('Pause guide'):t('Resume guide')),'secondary')}${btn('nearest',icon('audio-lines')+t('Nearest story'),'primary')}</div>
 <div id="closeby">${candidates.length?section(gps?t('Nearest stories'):t('On your route'),rows(candidates,{distance:!!gps})):''}</div>
 <p class="hint">${icon('info')}${tr("Keep Rove open and your screen on for GPS triggers. Your location stays on this device.","Mantén Rove abierto y la pantalla encendida para que el GPS active las historias. Tu ubicación se queda en este dispositivo.")}</p>`)
}
function liveNow(){return selected?`<div class="section">${storyRow(selected,people(selected)||selected.title,'playOne')}${trackControls(selected)}</div>`:''}
function pickPage(){return wrap(`<div class="row spread"><h2>${pickMode==='from'?t('Starting point'):t('Destination')}</h2>${btn('cancelPick',t('Cancel'),'textBtn')}</div><p class="note" style="margin:4px 0 10px">${tr("Move the map to place the centre marker.","Mueve el mapa para ubicar el marcador central.")}</p>${btn('confirmPin',icon('map-pin')+t('Use this point'),'primary')}`)}
function mini(){
 let html='';
 if(tracking&&page!=='live')html=`<div class="miniBar">${btn('livePage',icon('audio-lines')+`<span class="grow"><b>${t("Live guide")}</b><small class="cut">${liveError?t('Location unavailable'):selected&&playing?esc(selected.name):auto?t('Following your location'):t('Paused')}</small></span>`,'miniBtn')}${ib('auto',auto?'pause':'play',auto?t('Pause live guide'):t('Resume guide'))}${ib('end','x',t('End guide'))}</div>`;
 else if(selected&&page!=='live'&&(page!=='story'||active!==selected))html=`<div class="miniBar">${btn('nowPlaying',`<span class="pic">${art(selected)}</span><span class="grow"><b class="cut">${esc(selected.title)}</b><small class="cut">${esc(selected.name)}</small></span>`,'miniBtn')}${ib('toggle',playing?'pause':'play',playing?t('Pause'):t('Resume'),'playIcon')}${ib('stop','x',t('Close player'))}</div>`;
 $('mini').innerHTML=html
}
function syncMap(){
 if(page==='features'||page==='story'&&active?.feature){MapView.set('all');return}
 if(page==='pick'){MapView.redraw();return}
 if(page==='browse'){MapView.set('all',{scope:new Set(results(q,filter).map(s=>s.id))});return}
 if(page==='trip'||(page==='story'&&loopThrough&&!playlist&&route))MapView.set('route',{route,selected:page==='story'?active?.id:''});
 else if(page==='story')MapView.set('point',{active});
 else if(page==='live'&&gps)MapView.set('gps',{route:liveRoute});
 else if(page==='live'&&liveRoute)MapView.set('route',{route:liveRoute});
 else if(page==='home'&&gps)MapView.set('gps');
 else MapView.set('all');
}
function render({keepMap=false,scroll=0,keepSize=false}={}){
 if(!keepSize){collapsed=false;main.dataset.size=({home:'home',story:'full',features:'full',trip:'full',live:'full',plan:'full',browse:'full',bookmarks:'full',pick:'pick'})[page]}
 view.innerHTML=({home:homePage,plan:renderPlan,trip:tripPage,story:storyPage,features:featuresPage,live:livePage,pick:pickPage,browse:browsePage,bookmarks:savedPage})[page]();
 view.scrollTop=scroll;head();nav();mini();labelGrip();
 if(page==='browse'){
   const chosen=view.querySelector('.chips .active');
   if(chosen?.parentElement){
     const strip=chosen.parentElement;
     strip.scrollLeft=Math.max(0,chosen.offsetLeft-strip.offsetLeft-(strip.clientWidth-chosen.offsetWidth)/2);
   }
 }
 if(!keepMap)syncMap();
 if(page==='live')updateLive();
}
function go(p){
 if(mobile()&&main.dataset.size==='pick'&&p!=='pick')collapsed=false;
 if(moreSpeaking)endMore();
 if(p==='story'&&page!=='story'){backPage=page;prevPageScroll=view.scrollTop}
 if(['home','plan','browse','bookmarks'].includes(p))tab=p;
 if(p==='features'){
   if(page!=='features'&&page!=='story')featureBack=page;
   tab='browse'
 }
 if(p==='trip')tab='plan';
 page=p;render()
}
function back(){
 if(page==='story'){let y=prevPageScroll;go(backPage==='live'&&!tracking?'home':backPage||'home');view.scrollTop=y}
 else if(page==='features')go(featureBack==='live'&&!tracking?'home':featureBack);
 else if(page==='trip')go('plan');
 else if(page==='live')go(liveRoute&&route===liveRoute?'trip':'home');
 else go('home')
}


function closeModal(){if(dialog.open)dialog.close();dialog.innerHTML=''}
function modal(title,html){
  dialog.innerHTML=`<div class="modal"><div class="sectionHead"><h2>${esc(title)}</h2>${ib('close','x',t('Close'),'sm plain')}</div>${html}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.modal').scrollTop=0;
}
dialog.addEventListener('click',e=>{if(e.target===dialog)closeModal()});
function newTrip(i){if(loopThrough)stop();preset=i;route=sample(i);from=route.waypoints[0];to=route.waypoints.at(-1);via=route.waypoints.slice(1,-1);go('trip')}
function calculate(){
 if(loopThrough)stop();
 if(!from||!to){pickPlace(!from?'from':'to');return}
 let data=Nav.route([from,...via,to]);
 if(data.error){toast(t(data.error),5100);return}
 route=data;
 if(!via.length&&records[from.id]&&records[to.id]){
   recentTrips=[[from.id,to.id],...recentTrips.filter(([a,b])=>a!==from.id||b!==to.id)].slice(0,5);
   save('trips',recentTrips)
 }
 go('trip');
}
function placeList(query){
 const term=normalize(query);
 const hot=['senggigi','p0','airport','kuta','bangsal','sembalun','tetebatu','selong-belanak','sade','tanjung-aan','ampenan','praya','bayan'].map(x=>records[x]);
 const used=new Set();
 const hits=term?all.filter(s=>!s.island&&normalize([s.name,s.id,englishStories[s.id]?.name,ES_STORIES[s.id]?.name].join(' ')).includes(term)).sort((a,b)=>{
   const rank=s=>s.id===term?0:normalize(s.name)===term?1:normalize(s.name).startsWith(term)?2:3;
   return rank(a)-rank(b)
 }).filter(s=>{
   const key=s.lng+','+s.lat;
   if(used.has(key))return false;
   used.add(key);return true
 }).slice(0,40):hot;
 const pinned=!term?setting('myLocation','locate-fixed',t('My location'),t('Use your phone’s GPS'))+setting('dropPin','map-pin-plus',t('Choose on map')):'';
 return pinned+(hits.length?hits.map(s=>setting('setPlace',s.type==='Hotel'?'map-pin':s.id==='airport'?'plane':'map-pin',s.name,s.type?t(s.type):t(s.category)+tr(' · Audio story',' · Audioguía'),s.id)).join(''):empty('map-pin',t('No matching mainland places'),t('Try a nearby village or place the point on the map. Use the live guide on the Gilis.'),btn('dropPin',t('Choose on map'),'secondary')))
}
function pickPlace(type){
 pickMode=type;
 modal(type==='from'?t('Where from?'):type==='via'?t('Add a stop'):t('Where to?'),searchbar('placeInput',t('Search a town, hotel or landmark'))+`<div class="result" id="places">${placeList('')}</div>`);
 $('placeInput').focus()
}
function setPlace(item){
 closeModal();
 if(pickMode==='from')from=item;else if(pickMode==='via')via.push(item);else to=item;
 preset=-1;
 if(page!=='plan')go('plan');else render();
 if((!from||!to)&&pickMode!=='via')pickPlace(!from?'from':'to')
}
function showStory(s){if(!s)return;if(loopThrough&&s!==selected){stop()}active=s;go('story')}
function updateControls(){
  const curr=page==='live'?selected:active;
  if($('seek')&&curr){
   let playingHere=playing&&selected===curr;
   const p=view.querySelector('.bigPlay');
   if(p){p.innerHTML=playLabel(playingHere);p.setAttribute('aria-label',playingHere?t('Pause'):t('Play story'))}
  }
  for(let b of document.querySelectorAll('.story .playIcon')){
   const story=byId[b.dataset.val],state=selected===story&&playing;
   b.innerHTML=icon(state?'pause':'play');b.setAttribute('aria-label',state?t('Pause'):t('Listen to ')+(story.feature?story.title:story.name));
  }
  mini()
}
function endMore(){
 if(moreSpeaking&&'speechSynthesis' in window)speechSynthesis.cancel();
 moreSpeaking=false;
 const b=view.querySelector('[data-a=moreAudio]');if(b)b.innerHTML=icon('volume-2')+t('Listen');
}
function more(){
 if(moreSpeaking){endMore();return}
 pause();moreSpeaking=true;
 const a=new SpeechSynthesisUtterance(active.more);a.lang=tr('en-GB','es-CO');
 if(lang==='es'){
  const voices=speechSynthesis.getVoices().filter(v=>/^es[-_]/i.test(v.lang));
  const voice=['es-CO','es-MX','es-US','es-419','es-ES'].map(code=>voices.find(v=>v.lang.replace('_','-')===code)).find(Boolean)||voices[0];
  if(voice){a.voice=voice;a.lang=voice.lang}
 }
 a.rate=speed*.96;
 const b=view.querySelector('[data-a=moreAudio]');if(b)b.innerHTML=icon('pause')+t('Stop');
 a.onend=()=>{moreSpeaking=false;if(b)b.innerHTML=icon('volume-2')+t('Listen')};
 a.onerror=()=>{if(moreSpeaking){moreSpeaking=false;if(b)b.innerHTML=icon('volume-2')+t('Listen');toast(t('A device voice is unavailable. You can still read the follow-up.'))}};
 speechSynthesis.speak(a)
}
function cancelAdvance(){job++;clearTimeout(timer)}
function stop(){
 pause();selected=null;list=[];loopThrough=false;savedFeatureQueue=false;audio.removeAttribute('src');audio.load();updateControls()
}
function pause(){rememberPosition(true);cancelAdvance();audio.pause();playing=false;updateControls()}

// Keep independent positions per narration. A short pause near the end counts as finished.
let pendingSeek=null,lastPoint=-1;
const resumeKey=s=>'position.'+lang+'.'+s.id;
function resumePosition(s){
 if(!s?.feature)return 0;
 const at=Number(read(resumeKey(s),0));
 return at>=4&&at<TRACKS[s.id]-4?at:0
}
function rememberPosition(force=false){
 if(!selected?.feature||pendingSeek!==null||!Number.isFinite(audio.currentTime))return;
 const pos=Math.floor(audio.currentTime);
 if(!force&&Math.abs(pos-lastPoint)<5)return;
 if(pos===lastPoint)return;
 lastPoint=pos;
 save(resumeKey(selected),pos>=4&&pos<TRACKS[selected.id]-4?pos:0)
}
window.addEventListener('pagehide',()=>rememberPosition(true));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')rememberPosition(true)});
function seekAt(position){
 pendingSeek=position;
 try{
  audio.currentTime=position;
  if(audio.readyState>0)pendingSeek=null
 }catch{}
 updateTime()
}
function updateTime(){
 rememberPosition();
 if(!$('seek')||!selected||page!=='live'&&active!==selected)return;
 const d=Number.isFinite(audio.duration)&&audio.duration>1?audio.duration:TRACKS[selected.id],t=pendingSeek??audio.currentTime??0;
 $('seek').max=d;$('seek').value=t;$('seek').style.setProperty('--pct',Math.min(100,100*t/d)+'%');$('elapsed').textContent=time(t);$('duration').textContent=time(Math.round(d));
}
function loadTrack(s){
 if(selected!==s)rememberPosition(true);
 const at=resumePosition(s);
 pendingSeek=at||null;lastPoint=at;
 selected=s;audio.src=buffered.get(s.id)||audioPath(s.id);audio.playbackRate=speed;audio.defaultPlaybackRate=speed;
 if('mediaSession' in navigator && window.MediaMetadata){
  try{navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:s.name,album:'Rove · Lombok',artwork:[{src:new URL('art/'+s.art+'.webp',location.href).href,type:'image/webp'}]})}catch{}
 }
}
function play(s,kind='story',resume=false){
 if(!s)return;
 if(!s.feature)savedFeatureQueue=false;
 if(s.feature&&tracking)stopTracking();
 if(s.feature&&(!hasRecording(s)||navigator.onLine===false&&!isSaved(s))){
  toast(tr('Download this story first or read it offline.','Descarga esta historia primero o léela sin conexión.'));return
 }
 if(tracking&&savedOnly&&!buffered.has(s.id)){
   toast(tr('Only downloaded audio is on. Change it in live guide options.','Solo se reproducen audios descargados. Puedes cambiarlo en las opciones de la guía.'));return
 }
 cancelAdvance();endMore();let id=job;playKind=kind;blockedAuto=false;
 if(kind!=='preview'){loopThrough=false;playlist=false}
 if(!resume||selected!==s||audio.error)loadTrack(s);
 if(audio.ended)audio.currentTime=0;
 audio.playbackRate=speed;playing=true;
 const p=audio.play();
 if(page==='live'){$('liveNow').innerHTML=liveNow();updateLive()}
 updateControls();updateTime();
 p.then(()=>{
  if(job!==id)return;
  if(tracking){heard.add(s.id);updateLive()}
  historyIds=[s.id,...historyIds.filter(k=>k!==s.id)].slice(0,12);save('recent',historyIds);
 }).catch(e=>{
  if(job!==id)return;
  playing=false;blockedAuto=e.name==='NotAllowedError';updateControls();
  if(kind==='gps'&&tracking&&!blockedAuto){
    retryAfter.set(s.id,Date.now()+60000);
    setTimeout(()=>{if(job===id)checkGPS()},450)
  }
  toast(e.name==='NotAllowedError'?t('Tap play to enable audio in this browser.'):t('Audio could not load. Open the story to read it, or retry when connected.'),5200);
  if(tracking)updateLive()
 });
}
function toggle(s=selected){
 if(!s)return;
 if(selected===s&&playing){pause();if(tracking){auto=false;if(page==='live')render({keepMap:true,keepSize:true,scroll:view.scrollTop})}return}
 if(selected!==s&&s.feature){startFeature(s);return}
 if(selected!==s){list=[s,...similar(s)];play(s)}else play(s,playKind,true)
}

function startFeature(s,continuous=false){
 if(!s?.feature)return;
 if(!hasRecording(s)||navigator.onLine===false&&!isSaved(s)){showStory(s);return}
 if(tracking)stopTracking();
 const queue=playableFeatures();
 savedFeatureQueue=savedFeaturesOnly||navigator.onLine===false;
 list=queue.includes(s)?queue:[s,...queue];
 playlist=continuous;loopThrough=continuous;
 play(s,continuous?'preview':'story',selected===s);
 if(page!=='story'||active!==s)showStory(s);
 else updateControls()
}
function startChapter(n){
 if(!active?.feature||!Number.isFinite(active.starts[n]))return;
 if(active!==selected)startFeature(active);
 else if(!playing)play(active,playKind,true);
 if(active===selected)seekAt(active.starts[n])
}
function playCollection(){
 const queue=collectionItems().filter(s=>navigator.onLine!==false||buffered.has(s.id));
 if(!queue.length){toast(tr('Connect to play or download these stories first.','Conéctate para escuchar o descargar estas historias.'));return}
 if(tracking)stopTracking();
 list=queue;loopThrough=true;playlist=true;
 play(list[0],'preview');showStory(list[0])
}
function launchPreview(at=0){
 if(!route?.stops.length)return;
 if(tracking)stopTracking();
 playlist=false;list=route.stops.map(v=>v.s).filter(s=>navigator.onLine!==false||buffered.has(s.id));
 if(!list.length){toast(tr('Connect to listen to this drive.','Conéctate para escuchar esta ruta.'));return}
 loopThrough=true;
 let s=list.includes(route.stops[at]?.s)?route.stops[at].s:list[0];play(s,'preview');showStory(s);
}
function step(delta){
 const here=page==='story'?active:selected;
 let arr=list;
 if(page==='live'&&gps){
  arr=liveChoices();
  if(!arr.includes(here))arr.unshift(here);
  if(arr.length<2){toast(tr('No other recordings available','No hay más audios disponibles'));return}
 }
 if(!here)return;
 if(here.feature){
  if(!arr.includes(here)||!arr.every(x=>x.feature)){
   savedFeatureQueue=savedFeaturesOnly||navigator.onLine===false;arr=playableFeatures()
  }
  arr=arr.filter(canQueueFeature);
  if(!arr.includes(here))arr.unshift(here);
  if(arr.length<2){toast(tr('No other recordings available','No hay más audios disponibles'));return}
  if(tracking)stopTracking()
 }else if(!arr.includes(here)||arr.length<2&&!loopThrough)arr=[here,...similar(here)];
 const i=arr.indexOf(here),next=arr[(i+delta+arr.length)%arr.length];list=arr;
 play(next,loopThrough?'preview':page==='live'?'gps':'story');
 if(page==='story')showStory(next)
}
audio.addEventListener('timeupdate',updateTime);
audio.addEventListener('loadedmetadata',()=>{
 if(pendingSeek!==null&&selected)seekAt(pendingSeek);
 else updateTime()
});
audio.addEventListener('playing',()=>{if(selected){playing=true;updateControls()}});
audio.addEventListener('pause',()=>{if(!audio.ended&&selected&&audio.currentSrc===audio.src){playing=false;updateControls()}});
audio.addEventListener('ended',()=>{
 if(!selected)return;
 if(selected.feature){save(resumeKey(selected),0);lastPoint=Math.floor(audio.currentTime||0)}
 playing=false;updateControls();lastVoice=Date.now();
 if(loopThrough){
  const i=list.indexOf(selected);
  if(i>=0&&i<list.length-1){
   const id=job;timer=setTimeout(()=>{if(id!==job)return;const next=list.slice(i+1).find(x=>!x.feature||canQueueFeature(x));
    if(!next){loopThrough=false;toast(tr('End of available audio','Fin de los audios disponibles'));if(page==='story')render({keepSize:true});return}
    play(next,'preview');if(page==='story')showStory(next)},850)
  }else{loopThrough=false;toast(playlist?tr('Playlist finished','Fin de la lista'):t('You’ve reached the end of the drive.'));if(page==='story')render({keepSize:true})}
 }else if(tracking)setTimeout(checkGPS,5000)
});
function mediaKeys(){
 if(!('mediaSession' in navigator))return;
 for(let [key,act] of Object.entries({previoustrack:()=>step(-1),nexttrack:()=>step(1),pause,play:()=>{if(selected)play(selected,playKind,true)},seekto:e=>{if(selected)audio.currentTime=e.seekTime}})){
  try{navigator.mediaSession.setActionHandler(key,act)}catch{}
 }
}
const gpsOptions={enableHighAccuracy:true,maximumAge:6000,timeout:18000};
function gpsError(e){return e.code===1?t('Location is off. Allow location for this site in Safari settings, then try again.'):e.code===3?t('GPS timed out. Try again outdoors or choose a starting point.'):t('Location is unavailable. Try again outdoors or choose a place manually.')}
function inBounds(p){return p[0]>115.75&&p[0]<116.845&&p[1]>-9.05&&p[1]<-8.1}
function getLocation(choose){
 if(!navigator.geolocation){toast(t('This browser has no location access. Choose a place manually.'));return}
 if(choose)closeModal();toast(t('Finding your position…'),18500);
 navigator.geolocation.getCurrentPosition(pos=>{
   let p=[pos.coords.longitude,pos.coords.latitude];
   if(!inBounds(p)){toast(t('You’re outside the Lombok map. Pick a place or preview a drive.'));return}
   gps=p;gpsTime=Date.now();MapView.gps(p);toast(t('Location found'),1500);
   if(choose)setPlace({locationKind:'gps',name:'My location',lat:p[1],lng:p[0]});
   else{if(page==='home')render({keepMap:true});MapView.follow()}
 },e=>toast(gpsError(e),5200),gpsOptions)
}
let savedOnly=false;
const retryAfter=new Map();
const canPlayLive=s=>(!savedOnly&&navigator.onLine!==false)||buffered.has(s.id);
const liveChoices=()=>nearby().filter(canPlayLive);
let currentAccuracy=0,liveStarted=0,interests=read('interests',[]),liveId=0;
function checkGPS(){
 if(!tracking||!auto||!gps||playing||moreSpeaking||blockedAuto||liveError||Date.now()-lastVoice<4200||Date.now()-gpsTime>60000||currentAccuracy>1000)return;
 const gets=liveChoices().filter(s=>!(retryAfter.get(s.id)>Date.now())&&!heard.has(s.id)&&distance(s)<=s.radius&&currentAccuracy<=Math.max(s.radius*.9,200)&&(!interests.length||interests.some(topic=>inTopic(s,topic))));
 if(!gets.length)return;
 const s=gets[0];list=liveChoices();play(s,'gps');MapView.spot(s.id)
}
function updateLive(){
 if(page!=='live'||!$('locationInfo')){mini();return}
 let text=liveError||t('Waiting for a GPS fix…');
 if(gps&&!liveError){
   const s=nearby()[0];const detected=distance(s)<=s.radius;
   text=(!auto?t('Tap resume to continue automatic stories.'):blockedAuto?t('Tap play to enable audio.'):currentAccuracy>1000?t('Waiting for a more precise GPS signal.'):detected?`${tr('Near','Cerca de')} ${s.name}`:`${tr('Closest to','A')} ${tr(s.name+' · '+km(distance(s))+' away',km(distance(s))+' de '+s.name)}`)+` · ${tr(heard.size+' heard','Escuchadas: '+heard.size)}`;
   const l=$('closeby'),key=liveChoices().slice(0,4).map(x=>x.id+Math.round(distance(x)/100)).join();
   if(l&&l.dataset.key!==key){l.dataset.key=key;l.innerHTML=section(t('Nearest stories'),rows(liveChoices().slice(0,4),{distance:true}));updateControls()}
 }
 $('liveStatus').textContent=liveError?t('Location unavailable'):!gps?t('Finding your location…'):auto?t('Following your location'):t('Auto-play paused');
 if(savedOnly||navigator.onLine===false)text+=' · '+(progress?tr('Downloaded audio only','Solo audios descargados'):tr('No saved audio in this language','No hay audios descargados en este idioma'));
 $('locationInfo').innerHTML=esc(text)+(liveError?`<div>${btn('retry',t('Try again'),'textBtn')} &nbsp; ${btn('plan',t('Choose a route'),'textBtn')}</div>`:'')
}
async function wake(){
 try{if(navigator.wakeLock&&tracking&&document.visibilityState==='visible'&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null});if(!tracking)lock.release()}}catch{}
}
document.addEventListener('visibilitychange',()=>{if(tracking&&document.visibilityState==='visible'){wake();checkGPS()}});
function stopTracking(){
 liveId++;if(watchId!==null)navigator.geolocation?.clearWatch(watchId);
 watchId=null;tracking=false;auto=false;lock?.release().catch(()=>{});lock=null;gps=null;MapView.gps(null);MapView.spot('');liveError='';blockedAuto=false;stop()
}
function startTracking(r,local=!!$('localAudio')?.checked){
 savedOnly=local;retryAfter.clear();
 if(tracking)stopTracking();else stop();
 closeModal();tracking=true;auto=true;liveRoute=r;liveStarted=Date.now();heard.clear();lastVoice=0;gps=null;MapView.gps(null);liveError='';blockedAuto=false;
 // Unlock the shared audio element in the button's user gesture before a GPS fix.
 audio.src='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';audio.play().catch(()=>{});go('live');wake();
 const id=++liveId;
 if(!navigator.geolocation){liveError=t('No GPS access here. Use Safari or listen to a preview.');updateLive();return}
 watchId=navigator.geolocation.watchPosition(pos=>{
  if(!tracking||id!==liveId)return;
  let p=[pos.coords.longitude,pos.coords.latitude];
  if(!inBounds(p)){liveError=t('This guide covers Lombok and the nearby Gilis. You can preview any drive from anywhere.');updateLive();return}
  const first=!gps;liveError='';gps=p;gpsTime=Date.now();currentAccuracy=pos.coords.accuracy;
  MapView.gps(p);if(first&&page==='live')MapView.follow();
  checkGPS();updateLive()
 },err=>{if(tracking&&id===liveId){liveError=gpsError(err);if(err.code===1){lock?.release().catch(()=>{});lock=null}updateLive()}},gpsOptions)
}
function liveOptions(useRoute=false,edit=false){
 const specific=useRoute&&route;
 const downloaded=edit?savedOnly:!!specific&&specific.stops.length>0&&specific.stops.every(x=>buffered.has(x.s.id));
 modal(edit?t('Guide preferences'):t('Live audio guide'),`<div class="col">

  ${edit?'':`<p>${specific?t('Follow your drive and hear nearby stories, even if you take another road.'):t('As you travel through Lombok, nearby stories play automatically. No destination needed.')}</p>`}
  ${edit?'':`<p class="hint" style="margin-top:0">${icon('locate-fixed')}${tr("GPS stays on this device. Allow location and keep the screen on. Set up before driving or let a passenger use the controls.","Tu ubicación se queda en tu dispositivo. Permite el acceso y deja la pantalla encendida. Configura la guía antes de conducir o pídele a un pasajero que la controle.")}</p>`}
  ${progress||downloaded?`<label class="onlySaved"><input type="checkbox" id="localAudio" ${downloaded?'checked':''}><span>${tr('Only play downloaded audio','Solo reproducir audios descargados')}</span></label>`:''}
  ${btn(edit?'applyPrefs':specific?'beginTrip':'begin',icon('audio-lines')+(edit?t('Done'):t('Enable location & start')),'primary')}
  <div><h3>${tr("What would you like to hear?","¿Qué te gustaría escuchar?")}</h3><div id="prefs"></div></div>
  ${!edit?btn('tryDemo',t('Listen to a drive preview'),'textBtn',specific?'trip':0):''}</div>`);drawPrefs()
}
function drawPrefs(){
 $('prefs').innerHTML=`<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">${['All','New','Population',...Object.keys(tagColor)].map(k=>btn('pref',topicName(k),'chip '+((k==='All'?!interests.length:interests.includes(k))?'active':''),k)).join('')}</div>`;
}



const completeLabel=()=>tr('All '+stories.length+' GPS stories saved','Ya tienes las '+stories.length+' historias con GPS');
const mediaCache=()=>tr('rove.lombok.2.audio','rove.lombok.es.1.audio');
const swOK='serviceWorker' in navigator && window.isSecureContext;
let caching=null,swReady=false,downloadError='',buffered=new Map(),cacheEpoch=0;
let pack=stories,packName='',halt=false;
const downloadCount=()=>buffered.size?tr('Saved in English','Guardadas en español')+' · '+progress+'/'+stories.length+' GPS'+(features.length?' · '+featureCount()+'/'+featureAudio().length+tr(' long',' largas'):''):tr('Save audio for places without signal','Guarda audios para cuando no haya señal');
const gpsCount=()=>offline?completeLabel():tr(progress+' GPS stories saved',progress+' historias con GPS guardadas');

const pendingItems=items=>items.filter(s=>!buffered.has(s.id));
function packSize(items=stories){
 const bytes=pendingItems(items).reduce((sum,s)=>sum+recordingSize(s),0);
 return bytes<1000000?Math.ceil(bytes/1000)+' kB':(Math.ceil(bytes/100000)/10).toFixed(1).replace('.',tr('.',','))+' MB'
}
function saveChoice(action,items,title,val=''){
 const done=items.every(s=>buffered.has(s.id));
 return setting(action,done?'circle-check':'download',done?tr('Audio saved','Audios guardados'):title,done?tr('Listen without a signal','Escucha sin conexión'):languageName()+' · '+packSize(items),val,'saveChoice')
}
function reflectCache(){
 progress=stories.filter(isSaved).length;offline=progress===stories.length;
 if(page==='story'&&active?.feature&&hasRecording(active)&&$('featureDownload')){
   $('featureDownload').innerHTML=saveChoice('saveFeature',[active],tr('Save this story','Descargar esta historia'),active.id)
 }
 if(dialog.open&&$('downloadMenu'))$('downloadMenu').innerHTML=downloadMenu();
 for(const x of document.querySelectorAll('.downloads small'))x.textContent=downloadCount();
 if(dialog.open&&$('offlineStatus'))updateOffline()
}
function refreshSaved(){
 reflectCache();
 if((['home','bookmarks','trip','features'].includes(page)||page==='story'&&active?.feature&&navigator.onLine===false)||page==='browse'&&filter==='Downloaded')render({keepMap:true,keepSize:true,scroll:view.scrollTop});
 else if(page==='browse'&&$('storyResults'))$('storyResults').innerHTML=browseList()
}
if(swOK)navigator.serviceWorker.addEventListener('message',e=>{
 const data=e.data;
 if(data?.type!=='audio-saved'||data.lang!==lang||!Object.hasOwn(byId,data.id)||buffered.has(data.id))return;
 buffered.set(data.id,null);
 reflectCache();
 if(!downloading&&['bookmarks','trip','browse','features'].includes(page))refreshSaved()
});
async function bootOffline(){
 const epoch=++cacheEpoch;
 try{
  if(swOK&&!swReady)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{swReady=true;if(dialog.open)updateOffline()}).catch(()=>{});
  if(!window.caches)return;
  const cache=await caches.open(mediaCache());
  if(epoch!==cacheEpoch)return;
  caching=cache;
  // Keep an index of saved keys. The worker serves the recording when it is actually needed.
  if(swOK&&navigator.serviceWorker.controller&&cache.keys){
   const keys=await cache.keys();
   if(epoch!==cacheEpoch)return;
   for(const key of keys){
    const id=new URL(key.url).pathname.split('/').pop().replace(/\.mp3$/,'');
    if(Object.hasOwn(byId,id)&&!buffered.has(id))buffered.set(id,null)
   }
  }else{
   for(const s of recordings){
    if(epoch!==cacheEpoch)return;
    if(buffered.has(s.id))continue;
    const r=await cache.match(audioPath(s.id));
    if(!r)continue;
    const blob=await r.blob();
    if(epoch===cacheEpoch&&!buffered.has(s.id)&&blob.size===recordingSize(s))buffered.set(s.id,URL.createObjectURL(blob))
   }
  }
  if(epoch!==cacheEpoch||downloading)return;
  if(buffered.size)refreshSaved();if(tracking){updateLive();checkGPS()}
 }catch{}
}

function downloadMenu(){
 const group=(items,title,action,open,ico)=>{
   const count=items.filter(isSaved).length;
   const status=count+'/'+items.length+' '+tr('saved','guardadas');
   return `<div class="downloadGroup">
    ${setting(action,ico,title,status+(count===items.length?'':' · '+packSize(items)))}
    ${count?btn(open,icon('headphones')+tr('Listen offline','Escuchar sin conexión'),'textBtn'):''}
   </div>`
 };
 return group(stories,shortTitle(),'saveGPS','openSaved','map-pin')+
  (featureAudio().length?group(featureAudio(),featureTitle(),'saveFeatures','savedFeatures','library'):'')
}
function downloads(){
 if(downloading||!features.length){offlinePanel();return}
 modal(tr('Downloads','Descargas'),`<h3>${languageName()}</h3>
  <p class="note">${tr('Choose a collection. Only the missing recordings will download.','Elige una colección. Solo se descargarán los audios que te faltan.')}</p>
  <div id="downloadMenu">${downloadMenu()}</div>
  <p class="note">${tr('Recordings you play are saved automatically when space is available.','Los audios que escuchas se guardan automáticamente si hay espacio.')}</p>`)
}
function offlinePanel(items=stories,label=''){
 if(!downloading){
   pack=[...new Set(items)];packName=label||shortTitle();downloadError='';halt=false;
 }
 modal(tr('Downloads','Descargas'),`<div class="col">
  <div><h3>${esc(packName)}</h3><p class="note">${languageName()} · ${pack.length} ${pack.length===1?tr('story','historia'):tr('stories','historias')}</p></div>
  <div id="offlineStatus"></div>
  <p class="note">${pack[0]?.feature?tr('To save mobile data, download over Wi-Fi. You can save individual stories from the list.','Para ahorrar datos, descarga con wifi. También puedes elegir historias individuales en la lista.'):tr('Rove keeps the stories you play on this device when storage is available. To use less data, choose a route and tap “Save this drive”.','Rove guarda lo que escuchas en este dispositivo si hay espacio. Para usar menos datos, elige una ruta y toca «Descargar esta ruta».')}</p>
  <p class="note">${tr('Only English audio is included. Keep this page open while downloading.','Solo se incluyen audios en español. Deja esta página abierta durante la descarga.')}</p>
 </div>`);updateOffline()
}
function updateOffline(){
 const em=$('offlineStatus');if(!em)return;
 const left=pendingItems(pack).length,done=pack.length-left;
 const longPack=!!pack[0]?.feature;
 const action=left?tr('Download audio','Descargar audios')+' · '+packSize(pack):'';
 const status=!left?tr('Ready to listen offline','Listo para escuchar sin conexión'):tr(done+' of '+pack.length+' saved',done+' de '+pack.length+' guardadas');
 const control=downloading?btn('pauseSave',icon('pause')+(halt?tr('Pausing…','Pausando…'):tr('Pause download','Pausar descarga')),'secondary'):left?btn('download',icon('download')+action,'primary'):btn('close',icon('circle-check')+t('Done'),'primary');
 const focusPause=!!em.querySelector?.('[data-a="pauseSave"]:focus')&&downloading;
 em.innerHTML=`<div class="downBox" role="status">${icon(!left?'circle-check':downloading?'cloud-download':'headphones')}${status}</div>
 <progress aria-label="${status}" max="${pack.length}" value="${done}"></progress>
 ${downloadError?`<p class="hint issue">${esc(downloadError)}</p>`:''}<div style="height:12px"></div>${control}
 ${!downloading&&done?btn(longPack?'savedFeatures':'openSaved',icon('headphones')+tr('Browse saved audio','Ver audios descargados'),'textBtn'):''}
 <p class="hint">${icon('info')}${swReady&&navigator.serviceWorker.controller?t('Map and routes cached. Keep the app open during your trip. External links still need a connection.'):t('Keep this page open to use it without a signal. This browser may need a connection to reopen the app.')}</p>
 ${!downloading&&done&&(pack.length===stories.length||longPack)?btn('removeCache',tr('Remove saved audio','Borrar audios descargados'),'textBtn removeAudio'):''}
 ${!downloading&&features.length?btn('offline',tr('Manage downloads','Gestionar descargas'),'textBtn'):''}`;
 if(focusPause)em.querySelector('[data-a="pauseSave"]')?.focus?.({preventScroll:true})
}
async function download(){
 if(downloading)return;
 ++cacheEpoch;downloading=true;halt=false;downloadError='';updateOffline();
 const queue=pendingItems(pack);
 try{
  if(!caching&&window.caches)caching=await caches.open(mediaCache());
  if(!caching)throw Error('storage unavailable');
  let index=0;
  async function take(){
   while(index<queue.length&&!downloadError&&!halt){
    const s=queue[index++],key=audioPath(s.id);
    try{
     if(buffered.has(s.id))continue;
     for(let attempt=0;attempt<3;attempt++){
      try{
       const cached=await caching?.match(key);
       const res=cached||await fetch(key,{signal:AbortSignal.timeout(30000)});
       if(!res.ok||res.status!==200||res.headers.get('content-type')?.includes('html'))throw Error('missing audio');
       const clone=!cached&&caching?res.clone():null;
       const blob=await res.blob();
       if(blob.size!==recordingSize(s)){await caching?.delete(key);buffered.delete(s.id);throw Error('incomplete')}
       if(clone&&!await caching.match(key))await caching.put(key,clone);
       if(!buffered.has(s.id))buffered.set(s.id,swOK&&caching&&navigator.serviceWorker.controller?null:URL.createObjectURL(blob));
       break
      }catch(error){
       if(attempt===2||navigator.onLine===false||error.name==='QuotaExceededError'||halt)throw error;
       await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)))
      }
     }
     reflectCache()
    }catch{downloadError=t('Download interrupted. Reconnect and resume to keep the stories already saved.')}
   }
  }
  await Promise.all([take(),take()]);
 }catch{downloadError=t('Check your connection and available storage, then try again.')}
 downloading=false;
 if(halt&&pendingItems(pack).length)downloadError=tr('Paused. Tap Download to continue.','En pausa. Toca Descargar para continuar.');
 refreshSaved();
 if(!dialog.open)toast(downloadError||tr('Audio saved','Audios guardados'))
}
async function removeDownload(){
 if(downloading)return;
 const items=pack.filter(isSaved);
 const name=languageName()+' · '+packName+' ('+items.length+')';
 if(!items.length||!window.confirm(tr('Remove saved recordings for ','¿Borrar los audios descargados de ')+name+'?'))return;
 try{
  ++cacheEpoch;
  navigator.serviceWorker?.controller?.postMessage({type:'audio-clear',lang});
  const cache=window.caches?await caches.open(mediaCache()):null;
  for(const s of items){
   await cache?.delete(audioPath(s.id));
   const url=buffered.get(s.id);if(url)URL.revokeObjectURL(url);
   buffered.delete(s.id)
  }
  downloadError='';refreshSaved()
 }catch{refreshSaved();toast(t('Unable to remove audio. Try again later.'))}
}
function settings(){
 modal(t('Settings'),`<div class="col">
 ${setting('textSize','book-open',bigger?tr('Use standard text','Usar texto normal'):tr('Use larger text','Aumentar el texto'))}
 ${setting('language','globe',tr('Language · Idioma','Idioma · Language'),languageName())}
 <div><h3>${tr("Narration speed","Velocidad de narración")}</h3><div class="chips">${[.8,1,1.15,1.3].map(s=>btn('setSpeed',s+'×','chip '+(speed===s?'active':''),s)).join('')}</div></div>
 <div>${setting('offline','download',t('Offline guide'),downloadCount())}${setting('prefs','sliders-horizontal',t('Story interests'),interests.length?interests.map(topicName).join(', '):t('All topics'))}${setting('install','share',t('Add to Home Screen'),t('iPhone and Android'))}${setting('about','info',t('About Rove'),t('Sources, privacy and credits'))}</div>
 ${btn('clearRecent',t('Clear listening and route history'),'textBtn')}</div>`)
}
function about(){
 modal(t('About Rove'),`<div class="col"><p>${tr("Rove offers short GPS stories and longer stories about life on Lombok. Select a map pin or start the live guide. Use a navigation app for road directions.","Rove ofrece historias breves con GPS y relatos más largos sobre la vida en Lombok. Toca un punto del mapa o inicia la guía en vivo. Para las indicaciones de manejo, usa una app de navegación.")}</p>
 <h3>${tr("Stories and voices","Historias y voces")}</h3><p class="note">${tr("AI helped write these stories in English and Spanish from linked sources and generated the voices and illustrations. Some recordings are shorter than the written stories. Voices and local pronunciations can vary. Open “Read the story” to check a source. Follow-ups use your device’s voice. Search and suggestions use keywords, proximity and available offline MiniLM matches.","Usamos IA para preparar estas historias en español e inglés a partir de las fuentes citadas y para generar las voces e ilustraciones. Algunas grabaciones son más breves que el texto. Las voces y la pronunciación de los nombres locales pueden variar. Abre «Leer la historia» para ver la fuente. «Cuéntame más» usa la voz de tu dispositivo. Las búsquedas y sugerencias usan palabras clave, cercanía y coincidencias de MiniLM cuando están disponibles.")}</p>
 <h3>${tr("Location and privacy","Ubicación y privacidad")}</h3><p class="note">${tr("Your GPS position stays in this tab. Saved stories and recent trips stay in this browser. External maps open only by request and receive the selected route points or destination. Live playback works best with Rove visible.","Tu posición GPS se queda en esta pestaña. Las historias guardadas y las rutas recientes se conservan en este navegador. Si abres un mapa externo, recibirá los puntos de la ruta o el destino. La guía en vivo funciona mejor con Rove en pantalla.")}</p>
 <h3>${tr("Map credits","Créditos del mapa")}</h3><p class="note">${tr("Estimated routes omit traffic, closures, turn restrictions and ferries. Map and place data","Las rutas estimadas no tienen en cuenta el tráfico, los cierres, las restricciones de giro ni los ferris. Datos del mapa y de lugares")} © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">${tr("OpenStreetMap contributors","colaboradores de OpenStreetMap")}</a>, ${tr("via Geofabrik","a través de Geofabrik")}. <a href="./geo.js" download>${tr("Road database","Red vial")}</a> ${tr("and <a href=\"./places.js\" download>places</a> under","y <a href=\"./places.js\" download>lugares</a> bajo")} <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>.</p>
 <p class="note">${tr("Mapzen terrain via AWS Open Data. SRTM and GMTED2010 courtesy of USGS. ETOPO1 from NOAA.","Relieve de Mapzen a través de AWS Open Data. SRTM y GMTED2010 del USGS. ETOPO1 de la NOAA.")} <a href="./lucide-license.txt" target="_blank">${tr("Lucide icons","Íconos de Lucide")}</a> · <a href="./font-license.txt" target="_blank">DM Sans</a> · <a href="https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2" target="_blank" rel="noopener">MiniLM</a>.</p></div>`)
}
function labelGrip(){
 const full=main.dataset.size==='full',grip=$('grip');
 const label=full?tr('Show map','Ver mapa'):tr('Expand','Ampliar');
 grip.setAttribute('aria-label',label);
 grip.innerHTML=page==='home'&&!collapsed?'<span></span>':`<span></span><b>${label}</b>`
}
function sizePanel(s){main.dataset.size=s;collapsed=s==='small';labelGrip()}
function expand(){
 if(page==='pick')return;
 if(collapsed){render({keepMap:true});return}
 sizePanel(main.dataset.size==='full'?'half':'full')
}
let startY=0,movedGrip=false;
$('grip').onpointerdown=e=>{startY=e.clientY;movedGrip=false;e.currentTarget.setPointerCapture(e.pointerId)};
$('grip').onpointerup=e=>{
 if(page==='pick')return;
 const d=e.clientY-startY;movedGrip=Math.abs(d)>19;
 if(movedGrip){if(d>0)sizePanel(main.dataset.size==='full'?'half':'small');else sizePanel(collapsed?'half':'full')}
};
window.mapTap=()=>{if(page==='pick')return;if(mobile()&&main.dataset.size==='full')sizePanel('half')};
function bookmark(id){
 saved=saved.includes(id)?saved.filter(k=>k!==id):[id,...saved];save('saved',saved);
 if(page==='story')view.querySelector('[data-a=save]').outerHTML=saveButton(active);
 else render({keepSize:true,scroll:view.scrollTop});
 toast(saved.includes(id)?t('Saved to your stories'):t('Removed from saved stories'),1500)
}
function setSpeed(n){speed=n;audio.playbackRate=n;save('speed',n);let control=view.querySelector('.speed');if(control)control.textContent=n+'×'}

function handle(a,v){
 switch(a){
 case 'home':filter='All';q='';go('home');break;
 case 'browse':filter='All';q='';go('browse');break;
 case 'plan':case 'bookmarks':go(a);break;
 case 'close':closeModal();break;
 case 'back':back();break;
 case 'grip':if(!movedGrip)expand();movedGrip=false;break;
 case 'plus':MapView.zoom(1.48);break;
 case 'minus':MapView.zoom(1/1.48);break;
 case 'fit':if(page==='pick')MapView.set('all');else syncMap();break;
 case 'here':if(page==='live'&&gps)MapView.follow();else getLocation(false);break;
 case 'marker':if(page==='pick'){setPlace(byId[v]);break}if(byId[v])showStory(byId[v]);break;
 case 'story':showStory(byId[v]);break;
 case 'save':bookmark(v);break;
 case 'destination':from=null;to=null;preset=-1;via=[];pickPlace('to');break;
 case 'toThis':to=byId[v];from=null;via=[];preset=-1;go('plan');pickPlace('from');break;
 case 'place':pickPlace(v);break;
 case 'setPlace':setPlace(records[v]);break;
 case 'myLocation':getLocation(true);break;
 case 'dropPin':closeModal();pickBack=page;go('pick');MapView.set('all');break;
 case 'cancelPick':go(pickBack);break;
 case 'confirmPin':{const [lng,lat]=MapView.center();setPlace({lng,lat,locationKind:pickMode,name:'Pin'});break}
 case 'swap':[from,to]=[to,from];via.reverse();preset=-1;render({keepSize:true});break;
 case 'removeVia':via.splice(+v,1);preset=-1;render({keepSize:true});break;
 case 'calculate':calculate();break;
 case 'recentTrip':[from,to]=v.split('|').map(k=>records[k]);via=[];preset=-1;calculate();break;
 case 'sample':newTrip(+v);break;
 case 'editTrip':preset=-1;go('plan');break;
 case 'demo':newTrip(+v);launchPreview();break;
 case 'tryDemo':closeModal();if(v!=='trip')newTrip(6);launchPreview();break;
 case 'playNew':case 'playSaved':filter=a==='playSaved'?'Downloaded':'New';q='';playCollection();if(page==='story'){tab='browse';backPage='browse';prevPageScroll=0;nav()}break;
 case 'playList':playCollection();break;
 case 'features':case 'savedFeatures':closeModal();savedFeaturesOnly=a==='savedFeatures';go('features');break;
 case 'filterFeatures':savedFeaturesOnly=!savedFeaturesOnly;render({keepSize:true,keepMap:true});break;
 case 'playFeature':if(selected?.id===v&&playing)pause();else startFeature(byId[v]);break;
 case 'playFeatures':startFeature(playableFeatures()[0],true);break;
 case 'featureChapter':startChapter(+v);break;
 case 'exitFeatures':stop();go('features');break;
 case 'saveFeature':if(byId[v]?.feature&&hasRecording(byId[v]))offlinePanel([byId[v]],byId[v].title);break;
 case 'saveFeatures':offlinePanel(featureAudio(),featureTitle());break;
 case 'saveGPS':offlinePanel(stories,shortTitle());break;
 case 'preview':launchPreview();break;
 case 'exitPreview':stop();go(playlist?'browse':'trip');break;
 case 'playTrip':if(playing&&selected?.id===v)pause();else launchPreview(route.stops.findIndex(x=>x.s.id===v));break;
 case 'playOne':if(selected?.id===v){toggle();break}list=[byId[v],...similar(byId[v])];play(byId[v]);break;
 case 'toggle':toggle();break;
 case 'playActive':toggle(page==='live'?selected:active);break;
 case 'stop':stop();break;
 case 'nowPlaying':showStory(selected);break;
 case 'speed':{let p=[1,1.15,1.3,.8];setSpeed(p[(p.indexOf(speed)+1)%p.length]);break}
 case 'setSpeed':setSpeed(Number(v));settings();break;
 case 'prev':step(-1);break;
 case 'next':step(1);break;
 case 'moreAudio':more();break;
 case 'showText':if(page==='live'){showStory(selected)}$('readStory').open=true;$('readStory').scrollIntoView({block:'nearest'});break;
 case 'shuffle':{const a=results(q,filter);showStory(a[Math.floor(Math.random()*a.length)]);break}
 case 'filter':filter=v;if(page!=='browse')q='';go('browse');break;
 case 'resetSearch':q='';filter='All';go('browse');break;
 case 'live':if(tracking)go('live');else liveOptions();break;
 case 'livePage':go('live');break;
 case 'liveTrip':liveOptions(true);break;
 case 'beginTrip':startTracking(route);break;
 case 'begin':startTracking(null);break;
 case 'retry':startTracking(liveRoute,savedOnly);break;
 case 'pref':interests=v==='All'?[]:interests.includes(v)?interests.filter(k=>k!==v):[...interests,v];if(Object.keys(tagColor).every(k=>interests.includes(k)))interests=[];save('interests',interests);drawPrefs();break;
 case 'applyPrefs':if($('localAudio'))savedOnly=!!$('localAudio').checked;closeModal();checkGPS();updateLive();break;
 case 'prefs':liveOptions(false,true);break;
 case 'auto':auto=!auto;if(!auto)pause();else if(selected&&audio.paused&&!audio.ended)play(selected,playKind,true);else{blockedAuto=false;checkGPS()}
   if(page==='live')render({keepMap:true,keepSize:true,scroll:view.scrollTop});else mini();break;
 case 'nearest':if(gps){list=liveChoices();let s=list[0];if(!s){toast(tr('No saved audio in this language','No hay audios descargados en este idioma'));break}play(s,'gps');MapView.spot(s.id)}else toast(t('Waiting for your location. You can play a story from the map.'));break;
 case 'end':stopTracking();if(liveRoute){route=liveRoute;preset=samples.findIndex(x=>x.data===route);from=route.waypoints[0];to=route.waypoints.at(-1);via=route.waypoints.slice(1,-1)}go(liveRoute?'trip':'home');break;
 case 'textSize':bigger=!bigger;save('largeType',bigger);fontSize();head();if(dialog.open)settings();else $('head').querySelector('[data-a="textSize"]')?.focus?.();break;
 case 'saveTrip':offlinePanel(route.stops.map(x=>x.s),tr('This drive','Esta ruta'));break;
 case 'saveList':offlinePanel(collectionItems(),topicName(filter));break;
 case 'pauseSave':halt=true;updateOffline();break;
 case 'openSaved':closeModal();q='';filter='Downloaded';go('browse');break;
 case 'offline':downloads();break;
 case 'download':download();break;
 case 'removeCache':removeDownload();break;
 case 'settings':settings();break;
 case 'language':languagePanel();break;
 case 'setLang':setLanguage(v);break;
 case 'about':about();break;
 case 'install':modal(t('Add to Home Screen'),`<div class="col"><h3>${tr("On iPhone","En el iPhone")}</h3><p>${tr("Open this site in Safari. Tap Share, then Add to Home Screen. If that action is hidden, tap More or Edit Actions. Choose Open as Web App if available, then Add.","Abre este sitio en Safari. Toca Compartir y luego Agregar a inicio. Si no aparece, toca Más o Editar acciones. Si ves la opción Abrir como app web, actívala y toca Agregar.")}</p><h3>${tr("On Android","En Android")}</h3><p>${tr("Open the browser menu in Chrome, then Install app or Add to Home screen.","En Chrome, abre el menú y elige Instalar aplicación o Agregar a la pantalla principal.")}</p><p class="hint">${tr("Launch the new icon, sign in if prompted and download the guide before setting off.","Abre la guía desde el nuevo ícono, inicia sesión si te lo pide y descárgala antes de salir.")}</p></div>`);break;
 case 'clearRecent':for(const s of features)for(const l of ['en','es'])save('position.'+l+'.'+s.id,0);historyIds=[];recentTrips=[];save('recent',[]);save('trips',[]);closeModal();render({keepMap:true,keepSize:true});toast(t('Recent stories and routes cleared.'));break;
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b)handle(b.dataset.a,b.dataset.val)});
document.addEventListener('change',e=>{if(e.target.id==='topics')handle('filter',e.target.value)});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='placeInput'){$('places').innerHTML=placeList(t.value);$('places').scrollTop=0}
 if(t.id==='searchStories'){q=t.value;MapView.showOnly(new Set(results(q,filter).map(s=>s.id)));$('storyResults').innerHTML=browseList()}
 if(t.id==='seek'){
  const s=page==='live'?selected:active;
  if(!s)return;
  if(s!==selected){if(s.feature&&tracking)stopTracking();pause();loopThrough=false;playKind='story';loadTrack(s)}
  seekAt(+t.value)
 }
});
window.addEventListener('offline',()=>toast(offline?t('Offline · Your Lombok guide is ready.'):t('Offline · Browse the map and read stories. Uncached audio may need a connection.')));
window.addEventListener('online',()=>{retryAfter.clear();if(tracking){checkGPS();updateLive()}if(['home','features'].includes(page))refreshSaved();if(page==='story'&&active?.feature)render({keepMap:true,keepSize:true,scroll:view.scrollTop})});
window.addEventListener('offline',()=>{if(['home','features'].includes(page))refreshSaved()});
const openCollection = new URLSearchParams(window.location?.search||'').get('listen');
if(openCollection==='long'&&features.length){page='features';tab='browse'}
if(['new','population'].includes(openCollection)){
 filter=openCollection==='new'?'New':'Population';page='browse';tab='browse';
}
if(!openCollection&&new URLSearchParams(window.location?.search||'').get('drive')==='bangsal'){
 preset=6;route=sample(6);from=route.waypoints[0];to=route.waypoints.at(-1);via=route.waypoints.slice(1,-1);page='trip';tab='plan'
}
document.addEventListener('error',e=>{
 const img=e.target;
 if(img?.tagName==='IMG'&&img.getAttribute('src')?.includes('art/'))img.src='./logo.svg'
},true);
mediaKeys();render();bootOffline();$("opening")?.remove?.();

