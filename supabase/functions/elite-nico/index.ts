import { handle } from './handler.mjs'
Deno.serve(req=>handle(req,(key:string)=>Deno.env.get(key)))
