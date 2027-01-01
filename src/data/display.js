// Older drafts linked a project to the ribbon through the client editor.
export function placement(project, clients) {
  return project.placement || (clients.some(c => c.projectId === project.id) ? 'both' : 'top')
}

export function displayProjects(site) {
  const clients = site.clients?.items || []
  const projects = (site.work?.items || []).filter(p => !p.hidden && p.title.trim())
  const featured = projects.filter(p => placement(p, clients) !== 'bottom')
  const ribbon = []
  const linked = new Set()
  for (const c of clients) {
    if (c.projectId) linked.add(c.projectId)
    if (c.hidden) continue
    if (!c.projectId) {
      if (c.logo) ribbon.push(c)
      continue
    }
    const project = projects.find(p => p.id === c.projectId)
    if (!project || placement(project, clients) === 'top') continue
    const logo = project.logo || c.logo
    if (logo) ribbon.push({ ...c, logo, project })
  }
  for (const p of projects) {
    if (linked.has(p.id) || !p.logo || placement(p,clients) === 'top') continue
    ribbon.push({ name:p.client || p.title, logo:p.logo, project:p })
  }
  return { featured, ribbon }
}
