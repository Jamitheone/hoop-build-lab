// English and Spanish strings for every user-facing line. English stays the source of truth (copy.ts, attribute names are also the stored keys), Spanish is hand-written neutral Latin American Spanish.
import type { GateErr } from '../lib/builds';
import { ACCURACY_NOTE, APP_NAME, COST_NOTE, COST_UNKNOWN, DISCLAIMER, HOW_IT_WORKS, PRIVACY_STATEMENT, SUBTITLE, TITLES } from './copy';

export type Lang = 'en' | 'es';
export const LANG_KEY = 'hbl.lang.v1';

export function deviceLang(): Lang {
  try {
    return /^es/i.test(Intl.DateTimeFormat().resolvedOptions().locale) ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

const en = {
  appName: APP_NAME, subtitle: SUBTITLE, disclaimer: DISCLAIMER, privacy: PRIVACY_STATEMENT, accuracy: ACCURACY_NOTE,
  costNote: COST_NOTE, costUnknown: COST_UNKNOWN, how0: HOW_IT_WORKS[0], how1: HOW_IT_WORKS[1], how2: HOW_IT_WORKS[2], how3: HOW_IT_WORKS[3],
  tabPlanner: TITLES.planner, tabNextBuy: TITLES.nextBuy, tabSaved: TITLES.saved, tabAbout: TITLES.about,
  version: 'Version {v}', language: 'Language', hDisclaimer: 'Disclaimer', hPrivacy: 'Privacy', hHow: 'How it works', hAccuracy: 'Accuracy',
  whereYouStand: 'Where you stand', gatesSummary: '{a} of {b} gates met now. {c} met at your target.',
  nextGate: 'Next gate', nextGateA11y: 'Next gate: {name}, {n} points to go',
  toGo1: '1 point to go: {text}', toGoN: '{n} points to go: {text}', and: ' and ', toWord: 'to',
  noGate: 'No open gate fits under your caps right now.', enterCurrent: 'Enter your current attribute values to see what is next.',
  costPerPoint: 'Cost per point: {v}', segAttrs: 'Attributes', segGates: 'Gates',
  capHelp: 'Cap is the highest your build can go. Target is optional: leave it blank to stay where you are.',
  overCap: 'Target is above your cap for: {list}.', current: 'Current', cap: 'Cap', target: 'Target',
  currentA11y: '{n} current', capA11y: '{n} cap', targetA11y: '{n} target',
  clearAll: 'Clear all values', clearTitle: 'Clear all values?', clearBody: 'This empties the planner. Saved builds are not touched.',
  cancel: 'Cancel', clear: 'Clear', metNow: 'Met now', metTarget: 'Met at target', aboveCaps: 'Above your caps', locked: 'Locked',
  needsAll: 'Needs all of:', needsAny: 'Needs any one of:', needs: 'Needs:',
  needLine: '{stat} {have} of {need}', toGoSuffix: ', {gap} to go', metSuffix: ', met', aboveCapSuffix: ', above your cap',
  saveThis: 'Save this build', buildName: 'Build name', saveBuild: 'Save build', savedMsg: 'Saved on this device. Find it under Saved Builds.',
  untitled: 'Untitled build',
  nothingSaved: 'Nothing saved yet', nothingSavedBody: 'Save a build from Build Planner. It stays on this device.',
  savedLine: '{now} gates met now, {tgt} at target. {date}', load: 'Load', loadHint: 'Load {name} into Build Planner',
  del: 'Delete', delHint: 'Delete {name}', delTitle: 'Delete {name}?', delBody: 'This cannot be undone.',
  buyNext: 'Buy next', buyNextA11y: 'Buy next: {attr}, {now} of {cap}', roomLine: '{now} of {cap}, {left} left under the cap.',
  addPriority: 'Add attributes to your priority list below.',
  nothingToBuy: 'Nothing to buy. Every priority attribute is at its cap, or is missing a current value or a cap (enter both in Build Planner).',
  ranking: 'Ranking', noRanked: 'No ranked attributes yet.', priorityOrder: 'Priority order',
  priorityHelp: 'Top of the list is bought first, as long as it has room under its cap.', empty: 'Empty.',
  needsBoth: 'Needs current and cap', ofLine: '{cur} of {cap}', up: 'Up', down: 'Down', remove: 'Remove',
  moveUp: 'Move {n} up', moveDown: 'Move {n} down', removeHint: 'Remove {n} from priority',
  addHint: 'Add {n} to priority', addToPriority: 'Add to priority', allInList: 'Every attribute is already in the list.',
  tabPlannerShort: 'Planner', tabNextShort: 'Next Buy', tabSavedShort: 'Saved',
  pointsLeft: 'points to go', gatesWord: 'gates', filledOf: '{a} of {b} set', openPlanner: 'Open Build Planner',
  decHint: 'Decrease {n}', incHint: 'Increase {n}', legendNow: 'Current', legendCap: 'Cap', legendTarget: 'Target',
  leftWord: 'left', topPick: 'Buy next', startHere: 'Start here',
  noGatesYet: 'No gates yet. Add a gate in the Gates view to see how close you are.', noGatesTitle: 'No gates yet',
  noGatesBody: 'This app ships with no gates. Add the unlock thresholds from your own game above, and they will show up here with how far you are from each one.',
  addGateTitle: 'Add a gate',
  addGateHelp: 'A gate is something your game unlocks at set attribute values. Name it anything you like, then enter what it needs. You can keep up to {max}.',
  gateName: 'Gate name', requirementN: 'Requirement {n}', chooseAttr: 'Choose attribute', chooseAttrHint: 'Choose the attribute for requirement {n}',
  useAttrHint: 'Use {a} for requirement {n}', valueNeeded: 'Value needed', valueNeededA11y: 'Value needed for requirement {n}',
  removeReq: 'Remove requirement', removeReqHint: 'Remove requirement {n}', addReq: 'Add another requirement',
  addReqHint: 'Add a second or third requirement to this gate',
  modeHelp: 'With more than one requirement, does the gate need any one of them or all of them?',
  modeAny: 'Needs any one', modeAll: 'Needs all', addGateBtn: 'Add gate', gateAdded: 'Added {name}.',
  errName: 'Type a name for the gate.', errNameLong: 'Keep the name to {max} characters or fewer.', errNameTaken: 'You already have a gate with that name.',
  errFull: 'You can keep up to {max} gates. Remove one first.',
  errNoReq: 'Add at least one requirement: pick an attribute and type the value needed.',
  errIncomplete: 'Each requirement needs both an attribute and a value.', errDupAttr: 'Use each attribute only once in a gate.',
  errRange: 'Each value must be a whole number from 1 to {max}.', errGeneric: 'That gate could not be added. Check each requirement.',
  removeGateHint: 'Remove the gate {name}', removeGateTitle: 'Remove {name}?', removeGateBody: 'This removes the gate from this device. Saved builds are not touched.',
  savedLineNoGates: 'No gates added yet. {date}', savedLineOf: '{now} of {total} gates met now, {tgt} at target. {date}',
  gateWord: 'gate', gatesSummary1: '{a} of {b} gate met now. {c} met at your target.', allMet: 'Every gate you added is met.',
  langEn: 'English', langEs: 'Español',
};

const es: Record<keyof typeof en, string> = {
  appName: APP_NAME, subtitle: 'Planea builds y compras',
  disclaimer: 'Herramienta no oficial de fans, sin afiliación ni respaldo de ningún editor de juegos ni liga.',
  privacy: 'Esta app no recopila nada. No hay cuentas, análisis, anuncios ni rastreo, y no hace solicitudes de red. Todo lo que escribes se queda en este dispositivo, y al borrar la app se borra todo.',
  accuracy: 'Esta app no trae datos de ningún juego. Los requisitos son los que tú escribes, así que revisa cada uno en tu juego antes de gastar algo y actualízalo si tu juego cambia.',
  costNote: 'Se desconoce el costo por punto de atributo. Ninguna fuente confiable muestra un precio, así que esta app nunca lo adivina. Lee el precio en tu juego antes de comprar.',
  costUnknown: 'desconocido',
  how0: 'Requisitos: esta app no trae ninguno. Agrega los tuyos en el Planificador: un nombre que tú elijas, qué atributos y el valor que pide cada uno.',
  how1: 'Planificador: escribe tus valores actuales de atributos, tus topes y un objetivo opcional. Verás cuáles de tus requisitos cumples ahora, cuáles cumplirías con el objetivo y el más cercano que sigue bloqueado.',
  how2: 'Próxima compra: ordena los atributos por prioridad. La app elige el primero que aún tiene margen bajo su tope.',
  how3: 'Guardadas: guarda varias builds en este dispositivo y cárgalas de nuevo en el planificador.',
  tabPlanner: 'Planificador', tabNextBuy: 'Próxima compra', tabSaved: 'Guardadas', tabAbout: 'Acerca de',
  version: 'Versión {v}', language: 'Idioma', hDisclaimer: 'Aviso', hPrivacy: 'Privacidad', hHow: 'Cómo funciona', hAccuracy: 'Precisión',
  whereYouStand: 'Dónde estás', gatesSummary: '{a} de {b} requisitos cumplidos ahora. Cumplidos con tu objetivo: {c}.',
  nextGate: 'Siguiente requisito', nextGateA11y: 'Siguiente requisito: {name}, faltan {n} puntos',
  toGo1: 'Te falta 1 punto: {text}', toGoN: 'Te faltan {n} puntos: {text}', and: ' y ', toWord: 'a',
  noGate: 'Ningún requisito abierto cabe bajo tus topes por ahora.', enterCurrent: 'Escribe tus valores actuales de atributos para ver qué sigue.',
  costPerPoint: 'Costo por punto: {v}', segAttrs: 'Atributos', segGates: 'Requisitos',
  capHelp: 'El tope es lo más alto que puede llegar tu build. El objetivo es opcional: déjalo en blanco para quedarte donde estás.',
  overCap: 'El objetivo supera tu tope en: {list}.', current: 'Actual', cap: 'Tope', target: 'Objetivo',
  currentA11y: '{n}, actual', capA11y: '{n}, tope', targetA11y: '{n}, objetivo',
  clearAll: 'Borrar todos los valores', clearTitle: '¿Borrar todos los valores?', clearBody: 'Esto vacía el planificador. Las builds guardadas no se tocan.',
  cancel: 'Cancelar', clear: 'Borrar', metNow: 'Cumplido ahora', metTarget: 'Cumplido con el objetivo', aboveCaps: 'Supera tus topes', locked: 'Bloqueado',
  needsAll: 'Requiere todo esto:', needsAny: 'Requiere cualquiera de estos:', needs: 'Requiere:',
  needLine: '{stat} {have} de {need}', toGoSuffix: ', faltan {gap}', metSuffix: ', cumplido', aboveCapSuffix: ', supera tu tope',
  saveThis: 'Guardar esta build', buildName: 'Nombre de la build', saveBuild: 'Guardar build', savedMsg: 'Guardada en este dispositivo. Búscala en Guardadas.',
  untitled: 'Build sin nombre',
  nothingSaved: 'Aún no hay nada guardado', nothingSavedBody: 'Guarda una build desde el Planificador. Se queda en este dispositivo.',
  savedLine: '{now} requisitos cumplidos ahora, {tgt} con el objetivo. {date}', load: 'Cargar', loadHint: 'Cargar {name} en el Planificador',
  del: 'Eliminar', delHint: 'Eliminar {name}', delTitle: '¿Eliminar {name}?', delBody: 'Esto no se puede deshacer.',
  buyNext: 'Comprar a continuación', buyNextA11y: 'Comprar a continuación: {attr}, {now} de {cap}', roomLine: '{now} de {cap}, quedan {left} bajo el tope.',
  addPriority: 'Agrega atributos a tu lista de prioridad más abajo.',
  nothingToBuy: 'Nada que comprar. Cada atributo prioritario está en su tope o le falta un valor actual o un tope (escribe ambos en el Planificador).',
  ranking: 'Clasificación', noRanked: 'Aún no hay atributos clasificados.', priorityOrder: 'Orden de prioridad',
  priorityHelp: 'Lo primero de la lista se compra primero, siempre que tenga margen bajo su tope.', empty: 'Vacío.',
  needsBoth: 'Falta valor actual y tope', ofLine: '{cur} de {cap}', up: 'Subir', down: 'Bajar', remove: 'Quitar',
  moveUp: 'Subir {n}', moveDown: 'Bajar {n}', removeHint: 'Quitar {n} de la prioridad',
  addHint: 'Agregar {n} a la prioridad', addToPriority: 'Agregar a la prioridad', allInList: 'Todos los atributos ya están en la lista.',
  tabPlannerShort: 'Plan', tabNextShort: 'Comprar', tabSavedShort: 'Guardadas',
  pointsLeft: 'puntos que faltan', gatesWord: 'requisitos', filledOf: '{a} de {b} listos', openPlanner: 'Abrir el Planificador',
  decHint: 'Disminuir {n}', incHint: 'Aumentar {n}', legendNow: 'Actual', legendCap: 'Tope', legendTarget: 'Objetivo',
  leftWord: 'restan', topPick: 'Comprar a continuación', startHere: 'Empieza aquí',
  noGatesYet: 'Aún no hay requisitos. Agrega uno en la vista Requisitos para ver qué tan cerca estás.', noGatesTitle: 'Aún no hay requisitos',
  noGatesBody: 'Esta app no trae requisitos. Agrega arriba los umbrales de desbloqueo de tu propio juego y aparecerán aquí con lo que te falta para cada uno.',
  addGateTitle: 'Agregar un requisito',
  addGateHelp: 'Un requisito es algo que tu juego desbloquea con ciertos valores de atributos. Ponle el nombre que quieras y escribe lo que necesita. Puedes guardar hasta {max}.',
  gateName: 'Nombre del requisito', requirementN: 'Condición {n}', chooseAttr: 'Elegir atributo', chooseAttrHint: 'Elegir el atributo de la condición {n}',
  useAttrHint: 'Usar {a} en la condición {n}', valueNeeded: 'Valor requerido', valueNeededA11y: 'Valor requerido de la condición {n}',
  removeReq: 'Quitar condición', removeReqHint: 'Quitar la condición {n}', addReq: 'Agregar otra condición',
  addReqHint: 'Agregar una segunda o tercera condición a este requisito',
  modeHelp: 'Con más de una condición, ¿el requisito necesita cualquiera de ellas o todas?',
  modeAny: 'Basta con una', modeAll: 'Necesita todas', addGateBtn: 'Agregar requisito', gateAdded: 'Se agregó {name}.',
  errName: 'Escribe un nombre para el requisito.', errNameLong: 'El nombre debe tener {max} caracteres o menos.', errNameTaken: 'Ya tienes un requisito con ese nombre.',
  errFull: 'Puedes guardar hasta {max} requisitos. Quita uno primero.',
  errNoReq: 'Agrega al menos una condición: elige un atributo y escribe el valor requerido.',
  errIncomplete: 'Cada condición necesita un atributo y un valor.', errDupAttr: 'Usa cada atributo una sola vez en un requisito.',
  errRange: 'Cada valor debe ser un número entero de 1 a {max}.', errGeneric: 'No se pudo agregar el requisito. Revisa cada condición.',
  removeGateHint: 'Quitar el requisito {name}', removeGateTitle: '¿Quitar {name}?', removeGateBody: 'Esto quita el requisito de este dispositivo. Las builds guardadas no se tocan.',
  savedLineNoGates: 'Aún no hay requisitos agregados. {date}', savedLineOf: '{now} de {total} requisitos cumplidos ahora, {tgt} con el objetivo. {date}',
  gateWord: 'requisito', gatesSummary1: '{a} de {b} requisito cumplido ahora. Cumplidos con tu objetivo: {c}.', allMet: 'Cumples todos los requisitos que agregaste.',
  langEn: 'English', langEs: 'Español',
};

/** buildGate error code to its sentence key. */
export const GATE_ERR_KEY: Record<GateErr, 'errName' | 'errNameLong' | 'errNameTaken' | 'errFull' | 'errNoReq' | 'errIncomplete' | 'errDupAttr' | 'errRange' | 'errGeneric'> = {
  nameBlank: 'errName', nameLong: 'errNameLong', nameTaken: 'errNameTaken', full: 'errFull', noReq: 'errNoReq',
  reqIncomplete: 'errIncomplete', attrRepeat: 'errDupAttr', valueRange: 'errRange', invalid: 'errGeneric',
};

export type StrKey = keyof typeof en;
export const STRINGS: Record<Lang, Record<StrKey, string>> = { en, es };

export const ATTR_ES: Record<string, string> = {
  'Three-Point': 'Triple', 'Mid-Range': 'Media distancia', 'Free Throw': 'Tiro libre', 'Ball Handle': 'Manejo de balón',
  'Speed With Ball': 'Velocidad con balón', 'Pass Accuracy': 'Precisión de pase', 'Driving Dunk': 'Clavada en penetración',
  'Close Shot': 'Tiro cercano', 'Driving Layup': 'Bandeja en penetración', 'Standing Dunk': 'Clavada estática', 'Post Control': 'Control de poste',
  'Perimeter Defense': 'Defensa perimetral', Steal: 'Robo', Block: 'Tapón', 'Interior Defense': 'Defensa interior',
  'Def Rebound': 'Rebote defensivo', 'Off Rebound': 'Rebote ofensivo', Speed: 'Velocidad', Agility: 'Agilidad', Vertical: 'Salto vertical', Strength: 'Fuerza',
};
export const GROUP_ES: Record<string, string> = {
  Shooting: 'Tiro', Playmaking: 'Creación de juego', Finishing: 'Finalización', Defense: 'Defensa', Physicals: 'Físico',
};
export function format(s: string, v?: Record<string, string | number>): string {
  return v ? s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')) : s;
}

/** Translator for one language. t(key, vars), plus name lookups that fall back to the English key. */
export function translator(lang: Lang) {
  const t = (k: StrKey, v?: Record<string, string | number>) => format(STRINGS[lang][k], v);
  const attr = (n: string) => (lang === 'es' ? ATTR_ES[n] ?? n : n);
  const group = (n: string) => (lang === 'es' ? GROUP_ES[n] ?? n : n);
  const gate = (n: string) => n; // gate names are typed by the user, never translated
  const build = (n: string) => (n === STRINGS.en.untitled ? t('untitled') : n);
  return { lang, t, attr, group, gate, build };
}
export type Tr = ReturnType<typeof translator>;
