export async function onRequest({request,env,next}){
 const u=new URL(request.url),m=u.pathname.match(/^\/([a-z0-9-]{3,30})(\/admin)?\/?$/i);
 if(!m||['super','judge','view','admin','index','icons','api'].includes(m[1].toLowerCase()))return next();
 if(m[2])return Response.redirect(u.origin+'/?i='+m[1].toLowerCase(),302);
 return env.ASSETS.fetch(new URL('/view',u));
}
