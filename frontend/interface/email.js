// Both codes are entered in-app. No credential is placed in browser history.
function emailTools(){
    if(!account)return '<button class="wide" data-email="email-forgot">Recover by email</button>';
    if(account.emailVerified)return '<p>Recovery email verified</p>';
    return '<button class="wide" data-email="email-link">Add a recovery email</button><button class="wide" data-email="email-verify">Enter email verification code</button>';
}
function emailDialog(action){
    const dlg=$('accountDialog'), owner=account?.username;
    const details={
        'email-link':['Add a recovery email','Confirm your password to send a verification code.','Send code'],
        'email-verify':['Verify your email','Paste the code from your welcome email. It expires in 15 minutes.','Verify email'],
        'email-forgot':['Recover by email','Enter the address you verified for your account.','Request recovery code'],
        'email-reset':['Choose a new password','If that address is verified, a code will arrive by email. Check your spam folder too.','Set password']
    };
    const [title,detail,label]=details[action],request=action==='email-link'||action==='email-forgot';
    dlg.innerHTML='<form><h2 id="accountTitle">'+title+'</h2><p>'+detail+'</p>'+
        (request?'<label>Email address<input name="email" type="email" autocomplete="email" maxlength="254" required></label>':
        '<label>Email code<input name="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" required></label>')+
        (action==='email-link'?'<label>Current password<input type="password" name="password" autocomplete="current-password" required></label>':'')+
        (action==='email-reset'?'<label>New password<input type="password" name="newPassword" autocomplete="new-password" minlength="12" maxlength="128" required></label><small>12–128 characters with uppercase, lowercase and a number.</small>':'')+
        '<p role="status"></p><div><button type="button" data-cancel>Cancel</button> <button>'+label+'</button></div>'+
        (action==='email-forgot'?'<button type="button" data-existing>Already have an email code?</button>':'')+'</form>';
    const form=dlg.firstElementChild,status=form.querySelector('[role=status]');
    let busy=false;
    dlg.onclose=null;dlg.oncancel=e=>{if(busy)e.preventDefault()};
    form.querySelector('[data-cancel]').onclick=()=>{dlg.close();form.reset()};
    if(action==='email-forgot')form.querySelector('[data-existing]').onclick=()=>emailDialog('email-reset');
    form.onsubmit=async event=>{
        event.preventDefault();if(busy||account?.username!==owner)return;
        busy=true;const buttons=form.querySelectorAll('button');for(const b of buttons)b.disabled=true;
        try{
            await accountRequest(action,Object.fromEntries(new FormData(form)));
            if(account?.username!==owner){dlg.close();return}
            if(action==='email-forgot'){emailDialog('email-reset');return}
            if(action==='email-link'){emailDialog('email-verify');return}
            form.reset();dlg.close();
            if(action==='email-verify'){account.emailVerified=true;renderPanel();toast('Email verified. You can sign in or recover with this address.')}
            else toast('Password changed. Sign in with your new password.');
        }catch(err){status.textContent=err.message}
        finally{busy=false;for(const b of buttons)b.disabled=false}
    };
    if(!dlg.open)dlg.showModal();
    form.querySelector('input')?.focus();
}
