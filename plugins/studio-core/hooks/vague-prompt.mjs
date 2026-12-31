#!/usr/bin/env node
// UserPromptSubmit: "better graphics, smarter enemies" names areas and no technique, and whoever writes it may not know one.
// Points Claude at the skill that answers such a wish in the user's own words.
import { run, addContext, option, isOff } from './lib/hook-io.mjs'
import { gameProject } from './lib/project.mjs'

// JavaScript's \b sees only ASCII letters, so whole words are cut out with \p{L}.
const word = (list) => new RegExp(`(?<![\\p{L}\\d])(?:${list})(?![\\p{L}\\d])`, 'iu')

// Newcomers write "dusmanlar", "GRAFİKLER" and "ı" for "i"; the patterns below are matched on text without the marks.
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i')

// "Epic" with a capital is a product and a quality preset, and "looks good" or "daha iyi görünüyor"
// alone is approval, so they are matched only where they are a wish about the game.
const SO = '(?:(?:a bit|so|too|very|really|kinda|kind of|pretty|just|super|all|quite|still)\\s+){0,2}'
const VAGUE = [
  /gercekci/i, word('epik'), /guzellestir/i,
  /daha\s+(iyi|guzel|kaliteli|havali|profesyonel|eglenceli)\s+(gorun(sun|me|ur)|gozuk(sun|me|ur)|dursun|olsun|olmali|yap(?!ay)|hale|hisset(sin|me|tir(sin|me|\b)))/i,
  /\brealistic\b/i, /\bepic\b/, /\bjuic(y|ier)\b/i, /\b(more|looks?|feels?|be|it)\s+cinematic\b/i, /\bnext[- ]gen\b/i, /\bAAA\b/,
  /\b(make|makes|making|wants?|needs?|should)\b[^.!?\n]{0,60}\b(looks?|feels?)\s+(better|good|nicer?|cool|professional|amazing|awesome|real|alive)\b/i,
  /\bmake (it|this|everything|(the|my) game)\s+(better|nicer|prettier|cooler|more (fun|professional|beautiful|exciting|interesting|alive))\b/i,
  /\bmake\b[^.!?\n]{0,40}\b(nicer|prettier|cooler)\b/i, /\bmore\s+polish(ed)?\b/i,
  /(kotu|cirkin|ucuz|amator|garip|plastik gibi)\s+(gorunuyor|gozukuyor|duruyor|hissettiriyor)/i,
  new RegExp(`\\b(it|this|everything|(the|my) (game|world|map|level|city))\\s+(just\\s+)?(feels?|looks?)\\s+${SO}(flat|empty)\\b`, 'i'),
  new RegExp(`\\b(looks?|feels?|sounds?)\\s+${SO}(cheap|unfinished|ugly|bland|boring|lifeless|amateur(ish)?|bad|awful|terrible|horrible|weak|clunky|floaty|weird|stiff|fake|dead|washed out|like (crap|trash|garbage|plastic|a robot))\\b`, 'i'),
  new RegExp(`\\b(it'?s|((the|my|this) )?game is)\\s+${SO}(boring|ugly|bland|lifeless)\\b`, 'i'),
]
// A part of a game as a newcomer names it, beside a wish or a complaint in the same sentence.
const AREA = [
  /grafi[kg]|gorsel|gorunt|gorunum|animasyon|yapay\s*zeka|dusman|karakter|kaplama|yansima|isikland|golge|efekt|menu|arayuz|muzik|atmosfer|vurus|dovus|kontroller|agaclar|gokyuzu|her\s*sey/i,
  word('npc(ler\\p{L}*)?|isik(lar\\p{L}*)?|doku(lar\\p{L}*)|ses(i|ler\\p{L}*)?|harita\\p{L}*|bolum(ler\\p{L}*)?|modeller\\p{L}*|oyun(u|um|umu|umuz|umuzu)?(?!\\s+motor)|hareket(ler\\p{L}*)?|renkler\\p{L}*|dunya(yi)?'),
  word('gra(ph|f)i(cs|x)|visuals|animations?|textures?|reflections?|lighting|shadows|enem(y|ies|ys)|npcs?|ai|characters?|models|menus?|hud|ui|sounds?|music|levels?(?! of detail)|world|map|effects|explosions?|colou?rs|controls|combat|movement|the game|my game'),
]
const WISH = [
  /daha\s+(da\s+)?(iyi|guzel|kaliteli|havali|gercekci|akici|akilli|zeki|canli|dogal|modern|hizli|etkileyici|detayli|eglenceli)/i,
  /gelis(sin|meli|tir(?!ici|iyor|me(?!n|li)))|iyiles(sin|meli|tir)|guzelles|toparla|duzgun(les| olsun)/i,
  // As a predicate only: "düşmanlar aptal", "grafikler kötü duruyor", and not "kötü karakter" or "ucuz kılıç".
  /(?<!\p{L})(kotu|aptal|salak|cirkin|sikici|bitmemis|ruhsuz|cansiz|ucuz|yavan|berbat|rezalet|garip|amator|soluk|bulanik|zayif|karisik|basit|guzel degil)(lar|ler)?(?=\s*($|[,;:)]|(ve|ama|gibi|dur|gorun|gozuk|hisset|ol(mus|du)|geliyor|kal|duzelt|hareket)))/iu,
  /\b(cok|biraz|fazla)\s+bos\b|\bbos\s+(dur|hisset)/i,
  /\bbetter(?!-)\b|\b(nicer|prettier|smarter|cooler|improve[ds]?|polish (the|my|this|it|up)|more (alive|natural|fluid|beautiful|modern|detailed|interesting|fun))\b/i,
  new RegExp(`\\b(is|are)\\s+${SO}(ugly|stupid|dumb|cheap|boring|unfinished|lifeless|stiff|bland|bad|awful|terrible|horrible|clunky|annoying)\\b`, 'i'),
  /\bsucks?\b/i,
]
// Work on the code is no such wish, and neither is a question which of two is better or praise for what is there.
// "I can't code" and "oyunu test ettim" are how a newcomer begins one.
const CODE = word('refactor|tests?(?!\\s+ett)|errors?|types?|functions?|class(es)?|lint|build|api|loader|parser|module|bugs?|crash(es)?|exceptions?|(?<!(to|can.?t|cannot) )code|readme|docs?|files?|folders?|names?|wording|fonksiyon\\p{L}*|hata\\p{L}*|sinif\\p{L}*|derle\\p{L}*|kod(u|unu|lar\\p{L}*)?(?!\\s+bilm)|test(i|ini|ler\\p{L}*)|dosya\\p{L}*|klasor\\p{L}*|isim\\p{L}*')
const SETTLED = [
  /\b(which(ever)?|hangi(si)?|(was|were) better)\b|better (than|to|as|at|if|way)\b|daha\s+\p{L}+\s+(bir\s+\p{L}+\s+)?m[iu](?!\p{L})/iu,
  /daha\s+\p{L}+\s+(ol(du|mus)|gorunuyor|gorundu|gozukuyor|duruyor|calisiyor)|(simdi|artik)\s+(\p{L}+\s+){0,2}daha\s+\p{L}+\s*(,|$)|daha\s+\p{L}+(y?di)(?!\p{L})/iu,
  /\b(is|are|looks?|feels?)\s+(much |way |a lot |so much )?(better|nicer|smarter|prettier|good|great)\s*(now|already|thanks|,|$)/i,
]
const TECHNIQUE = /(pbr|high[- ]poly|procedural texture|global illumination|soft shadows?|environment map|planar reflection|fur shells?|tone[- ]?mapping|subsurface|anti-aliasing|depth of field|motion blur|level of detail|culling|normal map|displacement|shadow map|ambient occlusion|bloom|color grading|screen[- ]space|\bssr\b|god rays|volumetric|instancing|particle|hit[- ]?stop|knockback|hit reaction|weapon trail|camera shake|radial blur|slow motion|fracture|atmospheric scattering|aerial perspective|spline|skeletal|blockout|hdri|roughness|metalness|emissive|blend tree|state machine|behavior tree|navmesh|inverse kinematics|root motion|coyote time)/gi

const first = (list, text) => list.map((re) => text.match(re)).find(Boolean)
function wishIn(prompt) {
  for (const sentence of prompt.split(/[.!?\n]+/)) {
    const one = plain(sentence).trim()
    if (CODE.test(one)) continue
    if (first(VAGUE, one) || (first(AREA, one) && first(WISH, one) && !first(SETTLED, one))) return sentence.trim()
  }
}

run((input) => {
  if (isOff(option('prompt_coach', 'true'))) return
  const prompt = String(input.prompt ?? '')
  // A pasted document or a long brief is not a one-line wish; leave it alone.
  if (!prompt || prompt.length > 600) return
  // A work order for a thread names its own flow, also where it quotes the user's wish.
  if (/^\s*Order:/i.test(prompt)) return
  const wish = wishIn(prompt)
  if (!wish) return
  const named = new Set((prompt.match(TECHNIQUE) ?? []).map((t) => t.toLowerCase()))
  if (named.size >= 2) return
  if (!gameProject(input).isGame) return

  addContext('UserPromptSubmit', [
    `claude-game-workshop: a wish for something better in everyday words ("${wish.replace(/\s+/g, ' ').slice(0, 80)}"). The user may not know the terms and needs none.`,
    'Load the skill studio-core:make-it-better before planning: look at the running game, answer every area they named in their own words and order, short, and ask only what is theirs to decide. Do not ask for a technique, and do not cut several wishes down to one.',
    'One quality of one thing, such as "make the hit epic": studio-core:technique-vocabulary turns it into two or three named techniques.',
  ].join('\n'))
})
