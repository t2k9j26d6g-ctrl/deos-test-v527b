/* TEST only: one scoped read, independent of the copy preparation and cache. */
async function checkCodirTestRemoteRead() {
  const button = document.getElementById("testRemoteReadButton");
  const result = document.getElementById("testRemoteReadResult");
  const input = document.getElementById("testRemoteReadProject");
  if (!button || !result || !input || button.disabled) return;
  const projectId = input.value.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(projectId)) {
    result.textContent = "Saisis un identifiant de projet valide.";
    return;
  }
  button.disabled = true;
  result.textContent = "Vérification du contexte serveur TEST…";
  try {
    if (!window.DeosTest || !location.pathname.startsWith("/deos-test-v527b/") ||
        deosRemoteRuntime.environment !== "test") {
      throw Error("Contrôle interrompu : environnement distant TEST non confirmé.");
    }
    const auth = deosRemoteAuthService, adapter = deosRemoteAdapter;
    const context = deosRemoteRuntime;
    const client = auth?.getClient?.();
    const workspaceId = context.workspace?.id;
    const siteId = context.site?.id;
    if (!auth?.isAuthenticated?.() || !client || !adapter || !workspaceId) {
      throw Error("Contrôle interrompu : ouverture de session ou espace TEST non confirmé.");
    }
    if (!siteId || siteId === "site-fallback") {
      throw Error("Contrôle interrompu : le site affiché n’a pas été confirmé par le serveur.");
    }
    const wait = (request, label) => withRemoteTimeout(request, 15000, "TEST_READ_TIMEOUT", label+" : délai dépassé.");
    const read = async (request, label) => {
      const response = await wait(request, label);
      if (response?.error) throw Error(label+" : "+(response.error.message||"lecture impossible."));
      if (!response?.data) throw Error(label+" : aucune donnée confirmée.");
      return response.data;
    };
    const [activeId, workspace, site] = await Promise.all([
      read(client.rpc("deos_current_workspace_id"), "Espace actif"),
      read(client.from("workspaces").select("id,name").eq("id", workspaceId).maybeSingle(), "Espace TEST"),
      read(client.from("sites").select("id,workspace_id,name").eq("workspace_id", workspaceId).eq("id", siteId).maybeSingle(), "Site TEST")
    ]);
    const active = () => auth === deosRemoteAuthService && adapter === deosRemoteAdapter &&
      input.value.trim() === projectId && auth.isAuthenticated() && deosRemoteRuntime.environment === "test" &&
      deosRemoteRuntime.workspace?.id === workspaceId && deosRemoteRuntime.site?.id === siteId;
    if (!active() || activeId !== workspaceId || workspace.id !== workspaceId ||
        site.id !== siteId || site.workspace_id !== workspaceId) {
      throw Error("Contrôle interrompu : le contexte serveur diffère du contexte de la page.");
    }
    const project = await wait(adapter.getProject(projectId), "Lecture distante du projet");
    if (!active()) throw Error("Le contexte a changé pendant la lecture. Aucun résultat n’est retenu.");
    if (project && (project.workspaceId !== workspaceId || project.clientId !== projectId)) {
      throw Error("Réponse projet hors du périmètre attendu. Aucun résultat n’est retenu.");
    }
    const copy = window.DeosTest.ready() ? "Copie TEST prête." : "Copie TEST non prête.";
    const links = Object.entries(project?.project || {})
      .filter(([key]) => ["linkedFolders","linkedFolderIds","folderId","linkedFolderId"].includes(key))
      .map(([key,value]) => key+" : "+JSON.stringify(value).slice(0,320));
    const projectStatus = project ? "Référence projet trouvée. "+
      (project.deletedAt ? "Fiche supprimée côté serveur. " : "")+
      (links.length ? "Rattachements lus : "+links.join(" ; ")+". " : "Aucun champ de rattachement renvoyé. ")
      : "Référence projet non renvoyée par le serveur. ";
    result.textContent = "Lecture serveur réussie : "+workspace.name+" / "+site.name+". "+projectStatus+
      " "+copy+" Aucun changement ; ce contrôle ne vérifie pas les doublons.";
  } catch (error) {
    result.textContent = error?.message || "Lecture distante impossible.";
  } finally { button.disabled = false; }
}

