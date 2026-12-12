rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function authed() { return request.auth != null && request.auth.token.email_verified == true; }
    function em() { return request.auth.token.email; }
    function isSuper() { return authed() && em() == 'nasirahmadrahmati19@gmail.com'; }
    function hasProfile() { return exists(/databases/$(database)/documents/users/$(request.auth.uid)); }
    function me() { return get(/databases/$(database)/documents/users/$(request.auth.uid)).data; }
    function live() { return authed() && hasProfile() && me().active == true; }
    function isOwner() { return live() && me().role == 'owner' && me().workspace == em(); }
    function owns(ws) { return isOwner() && ws == em(); }
    function inWs(ws) { return live() && me().workspace == ws; }
    function grant(c) { return get(/databases/$(database)/documents/grants/$(c)).data; }
    function grantOk(c) {
      return grant(c).active == true
        && (grant(c).expiresAt == 0 || grant(c).expiresAt > request.time.toMillis())
        && (grant(c).maxUses == 0 || grant(c).uses < grant(c).maxUses);
    }
    function tabOf(c) { return c == 'loans' ? 'accounts' : c; }

    match /users/{uid} {
      allow get: if authed() && (request.auth.uid == uid || isSuper() || resource.data.workspace == em());
      allow list: if authed() && (isSuper() || resource.data.workspace == em());
      allow create: if isSuper() || (authed() && request.auth.uid == uid && (
        (request.resource.data.role == 'pending' && request.resource.data.tabs.size() == 0
          && request.resource.data.canEdit == false && request.resource.data.workspace == em())
        || (request.resource.data.role == 'member'
          && grantOk(request.resource.data.grantCode)
          && request.resource.data.workspace == grant(request.resource.data.grantCode).workspace
          && request.resource.data.tabs == grant(request.resource.data.grantCode).tabs
          && request.resource.data.canEdit == grant(request.resource.data.grantCode).canEdit)
      ));
      allow update: if isSuper()
        || (authed() && request.auth.uid == uid
            && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['name','photo','lastSeen']))
        || (authed() && request.auth.uid == uid
            && resource.data.role == 'pending'
            && request.resource.data.role == 'member'
            && grantOk(request.resource.data.grantCode)
            && request.resource.data.workspace == grant(request.resource.data.grantCode).workspace
            && request.resource.data.tabs == grant(request.resource.data.grantCode).tabs
            && request.resource.data.canEdit == grant(request.resource.data.grantCode).canEdit
            && request.resource.data.active == true)
        || (isOwner() && resource.data.workspace == em() && resource.data.role == 'member'
            && request.resource.data.role == 'member'
            && request.resource.data.workspace == resource.data.workspace);
      allow delete: if isSuper() || (isOwner() && resource.data.workspace == em() && resource.data.role == 'member');
    }

    match /grants/{code} {
      allow get: if authed();
      allow list: if authed() && (isSuper() || resource.data.workspace == em());
      allow create: if isSuper() || (isOwner() && request.resource.data.workspace == em());
      allow update: if isSuper() || (isOwner() && resource.data.workspace == em())
        || (authed() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['uses','usedBy']));
      allow delete: if isSuper() || (isOwner() && resource.data.workspace == em());
    }

    match /workspaces/{ws}/meta/settings {
      allow read: if inWs(ws) || isSuper();
      allow write: if owns(ws);
    }
    match /workspaces/{ws}/{coll}/{docId} {
      allow read: if coll != 'meta' && (owns(ws) || (inWs(ws) && me().tabs.hasAny([tabOf(coll)])));
      allow write: if coll != 'meta' && (owns(ws) || (inWs(ws) && me().canEdit == true));
    }
  }
}
