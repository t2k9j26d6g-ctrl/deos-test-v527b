/* Surface the latest imported mail brief in the TEST cockpit. */
(() => {
  const baseBuckets = getCockpitDirectionBuckets;
  const baseColumn = cockpitDirectionBucketHtml;
  const categories = { decide: "arbitrate", delegate: "pilot", waiting: "follow" };
  const titleKey = title => String(title || "").trim().toLocaleLowerCase("fr");
  const gmailLink = url => `<a class="secondary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Ouvrir dans Gmail</a>`;

  getCockpitDirectionBuckets = function () {
    const buckets = baseBuckets();
    const cards = Object.values(buckets).flat();
    const tracked = mailPilotRows();
    const seen = new Set();
    for (const mail of mailBriefDocuments()[0]?.mailBrief.items || []) {
      const bucket = categories[mail.category];
      const url = mailPilotSafeUrl(mail.url);
      if (!Object.hasOwn(categories, mail.category) || !url || seen.has(url)) continue;
      seen.add(url);
      const linked = tracked.find(row => mailPilotSafeUrl(row.item.mailPilot.url) === url);
      const matches = cards.filter(card => linked
        ? card.entity === linked.type && String(card.id) === String(linked.item.id)
        : titleKey(card.title) === titleKey(mail.title));
      if (matches.length === 1) {
        (matches[0].mailLinks ||= []).push(url);
      } else if (!linked) {
        buckets[bucket].push({ mail, url });
      }
    }
    return buckets;
  };

  cockpitDirectionBucketHtml = function (label, type, items) {
    const cards = items.filter(item => !item.mail);
    const mails = items.filter(item => item.mail);
    const linkedCards = cards.filter(item => item.mailLinks);
    if (!mails.length && !linkedCards.length) return baseColumn(label, type, cards);
    const links = linkedCards.map(card => `<div class="deos-direction-item"><strong>${esc(card.title)}</strong>${card.mailLinks.map(gmailLink).join("")}</div>`);
    const suggestions = mails.map(({ mail, url }) => `<div class="deos-direction-item"><strong>${esc(mail.title)}</strong><small>${esc(mail.proposal || mail.summary)}</small>${gmailLink(url)}</div>`);
    const column = baseColumn(label, type, cards);
    return column.replace(/<\/section>\s*$/, `<details><summary>Mails du brief (${mails.length + linkedCards.length})</summary>${links.join("")}${suggestions.join("")}</details></section>`);
  };

  const baseRenderCockpit = renderCockpit;
  renderCockpit = function () {
    baseRenderCockpit();
    const heading = document.querySelector(".deos-direction-column")?.parentElement;
    if (!heading) return;
    const date = mailBriefDocuments()[0]?.mailBrief.date;
    const status = document.createElement("p");
    status.className = "muted";
    status.textContent = date ? "Dernier brief importé : " + date : "Aucun brief importé";
    heading.before(status);
  };

  if (currentView === "cockpit") renderCockpit();
})();
