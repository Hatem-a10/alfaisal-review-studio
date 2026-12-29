/** authenticateBetterAuth strips both headers from every incoming request and sets them again from the verified session. */
export async function requestOwner(request:Request):Promise<boolean>{
 return !!request.headers.get('oai-authenticated-user-id')&&request.headers.get('x-review-studio-managed')==='1'&&request.headers.get('x-review-studio-owner')==='1';
}
