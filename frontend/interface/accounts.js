// Recovery codes are displayed in memory and never persisted by the app.
let issuedRecovery=null;
function securityActions(){
    if(!cloudMode)return '';
    if(!account)return '<button class="wide" data-account-action="reset-password">Use a saved recovery code</button>'+emailTools();
    const saved=issuedRecovery?.owner===account.username?
        '<section class="recovery-card"><strong>Save your recovery code</strong><p>Keep it in your password manager. You’ll need it if you forget your password.</p><code>'+esc(issuedRecovery.code)+'</code><button id="savedRecovery">I’ve saved it</button></section>':'';
    return saved+'<details class="account-tools"><summary>Account and room management</summary>'+
        emailTools()+'<p>A recovery code lets you set a new password if you forget this one.</p><button class="wide" data-account-action="recovery-code">Generate a recovery code</button>'+
        (sync&&me===0?'<button class="wide" data-account-action="delete-room">Delete shared room</button>':'')+
        '<button class="wide" data-account-action="delete-account">Delete my account</button></details>';
}
function wireSecurity(el){
    el.querySelectorAll("[data-email]").forEach(b=>b.onclick=()=>emailDialog(b.dataset.email));
    el.querySelectorAll('[data-account-action]').forEach(b=>b.onclick=()=>openAccountDialog(b.dataset.accountAction));
    if($('savedRecovery'))$('savedRecovery').onclick=()=>{issuedRecovery=null;renderPanel()};
}
function clearRoomView(){
    closeRoomSocket();clearTimeout(pollTimer);sync=null;version=0;me=0;
    state={avatars:structuredClone(defaultAv),gifts:[],photos:{},theme:'Night',lamp:true,interaction:null};
    if($('postbox').open)$('postbox').close();
    if($('accountDialog').open)$('accountDialog').close();
    delivery=null;clearPhotoTextures();persist();updatePeople();panel='settings';renderPanel();
}
function endAccountView(){
    homeGuide.signOut();
    account=null;issuedRecovery=null;localStorage.removeItem(pushOwnerKey);clearRoomView();
}
function openAccountDialog(action){
    const dlg=$('accountDialog'),owner=account?.username||null,room=sync?.code||null;
    const reset=action==='reset-password',issue=action==='recovery-code',roomOnly=action==='delete-room';
    const title=reset?'Reset your password':issue?'Generate recovery code':roomOnly?'Delete shared room':'Delete my account';
    const detail=reset?'Enter the recovery code you saved. A reset signs out every device and uses up that code.':
        issue?'Your new code replaces any earlier code. Save it somewhere private.':
        roomOnly?'This permanently erases this shared room for both people, including letters, pictures and gifts. Both accounts stay available.':
        room?'This permanently deletes your account and this shared room for both people, including letters, pictures and gifts. Your partner keeps their account.':
        'This permanently deletes your account and signs you out on every device.';
    dlg.innerHTML='<form><h2 id="accountTitle">'+title+'</h2><p>'+detail+'</p>'+
        (reset?'<label>Username<input name="username" autocomplete="username" autocapitalize="none" required></label><label>Recovery code<input name="code" autocomplete="off" spellcheck="false" required></label><label>New password<input name="newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label><small>12–128 characters, including uppercase, lowercase, and a number.</small>':
        '<label>Current password<input name="currentPassword" type="password" autocomplete="current-password" required></label>')+
        (!reset&&!issue?'<label>Type DELETE to confirm<input name="confirmation" autocomplete="off" spellcheck="false" pattern="DELETE" required></label>':'')+
        '<p role="status"></p><div><button type="button" data-cancel>Cancel</button> <button type="submit">'+
        (reset?'Set new password':issue?'Generate code':'Permanently delete')+'</button></div></form>';
    const form=dlg.firstElementChild,status=form.querySelector('[role=status]');
    if(reset)form.elements.username.value=$('username')?.value||'';
    form.querySelector('[data-cancel]').onclick=()=>dlg.close();
    let busy=false;
    dlg.oncancel=e=>{if(busy)e.preventDefault()};
    dlg.onclose=()=>{dlg.replaceChildren();dlg.onclose=null};
    form.onsubmit=async e=>{
        e.preventDefault();if(busy)return;
        if(owner!==(account?.username||null)||room!==(sync?.code||null)){dlg.close();return}
        const data=Object.fromEntries(new FormData(form));
        if(reset){data.recoveryCode=data.code;delete data.code}
        else data.room=room;
        busy=true;for(const b of form.querySelectorAll('button'))b.disabled=true;
        try{
            const result=await accountRequest(action,data);dlg.close();
            if(owner!==(account?.username||null))return;
            if(issue){issuedRecovery={owner,code:result.recoveryCode};panel='settings';renderPanel();$('savedRecovery')?.scrollIntoView({block:'nearest'})}
            else if(reset){toast('Password reset. Sign in and save a fresh recovery code.')}
            else if(roomOnly){clearRoomView();toast('Shared room deleted for both people')}
            else{endAccountView();toast('Your account has been deleted')}
        }catch(error){status.textContent=error.message||'Please try again.'}
        finally{busy=false;for(const b of form.querySelectorAll('button'))b.disabled=false}
    };
    dlg.showModal();
}
