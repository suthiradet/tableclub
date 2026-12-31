import {projectUrl, publishableKey} from './config.js'
export const enabled = Boolean(projectUrl && publishableKey)
let client
export async function start(onChange) {
  const {createClient} = await import('./vendor/supabase-2.121.0.js')
  client = createClient(projectUrl,publishableKey,{auth:{flowType:'pkce'}})
  client.auth.onAuthStateChange((event,session)=>{
    // Keep network requests outside the auth lock.
    setTimeout(()=>onChange(session?.user || null),0)
  })
}
export async function login(email) {
  const {error} = await client.auth.signInWithOtp({email,options:{
    emailRedirectTo:location.origin + location.pathname
  }})
  if(error) throw error
}
export async function logout(){
  const {error}=await client.auth.signOut({scope:'local'})
  if(error) throw error
}
export async function load(uid) {
  const [profile, favorites,recent] = await Promise.all([
    client.from('tc_profiles').select('nickname,avatar,handle,photo').eq('user_id',uid).maybeSingle().throwOnError(),
    client.from('tc_favorites').select('game_id').eq('user_id',uid).throwOnError(),
    client.from('tc_recent').select('game_id,opened_at,launches').eq('user_id',uid).order('opened_at',{ascending:false}).throwOnError()
  ])
  return {photo:profile.data?.photo,recent:recent.data,avatar:profile.data?.avatar,handle:profile.data?.handle,name:profile.data?.nickname || 'สมาชิก',ids:favorites.data.map(row=>row.game_id)}
}
export function rename(user_id,nickname,avatar,handle,photo){
  return client.from('tc_profiles').upsert({user_id,nickname,avatar,handle,photo}).throwOnError()
}
export function favorite(user_id,game_id,add){
  const table=client.from('tc_favorites')
  return (add ? table.upsert({user_id,game_id},{ignoreDuplicates:true})
    : table.delete().match({user_id,game_id})).throwOnError()
}

export async function googleEnabled(){
  const res=await fetch(projectUrl+'/auth/v1/settings',{headers:{apikey:publishableKey}})
  return res.ok && (await res.json()).external?.google===true
}
export async function google(){
  const {error}=await client.auth.signInWithOAuth({provider:'google',options:{
    redirectTo:location.origin+location.pathname
  }})
  if(error)throw error
}
export async function social(op,peer='',payload=''){
  const {data,error}=await client.rpc('tc_social',{op,peer,payload})
  if(error)throw error
  return data
}

export async function launch(game) {
  const {data,error}=await client.rpc('tc_launch',{game})
  if(error)throw error
  return Array.isArray(data)?data[0]:data
}
