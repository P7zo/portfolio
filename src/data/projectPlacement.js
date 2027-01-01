// Older saved projects predate the placement setting.
export function isFeatured(project) {
  return project.featured ?? (project.id !== 'irathna')
}
