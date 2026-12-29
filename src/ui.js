import markURL from './mark.svg?inline'
import { createElement, AudioLines, Pause, Play, SkipForward, SkipBack, Maximize, Minimize, X, Gift, ArrowRight, ArrowLeft, Hand, Sparkles, Images, Mail, Palette, Download, RotateCcw, Camera, Scan, Check, Plus, Trash2, Copy, ChevronRight, ChevronLeft, FileUp, Save, Send, ImagePlus, Snowflake, Music2, Star, Heart, Gem, Headphones, Smartphone, Monitor, BookOpen, TreePine, Expand, Share2 } from 'lucide'
const icons={AudioLines,Pause,Play,SkipForward,SkipBack,Maximize,Minimize,X,Gift,ArrowRight,ArrowLeft,Hand,Sparkles,Images,Mail,Palette,Download,RotateCcw,Camera,Scan,Check,Plus,Trash2,Copy,ChevronRight,ChevronLeft,FileUp,Save,Send,ImagePlus,Snowflake,Music2,Star,Heart,Gem,Headphones,Smartphone,Monitor,BookOpen,TreePine,Expand,Share2}
export const icon = name => createElement(icons[name],{width:20,height:20,'stroke-width':1.55,'aria-hidden':'true'}).outerHTML
export const button = (id,name,label,show=true) => `<button id="${id}" aria-label="${label}" title="${label}">${icon(name)}${show?`<span>${label}</span>`:''}</button>`
export const brand = `<img width="36" height="36" src="${markURL}" alt="">December Wishes`
export const byId = id => document.getElementById(id)
let timer
export function toast(message) {
  clearTimeout(timer)
  const node=byId('toast')
  node.textContent=message
  node.hidden=false
  timer=setTimeout(()=>node.hidden=true,3600)
}
