import CatalogGallery from '@/components/CatalogGallery'
import { getGithubNotesUser, isAllowedGithubLogin } from '@/utils/githubNotesAuth'
import { listCatalogs } from '@/utils/catalogs'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'カタログ図書館',
  description: '表紙・裏表紙だけですが、農業機械のカタログを並べました。検索やソートができます。',
}

export default async function CatalogPage() {
  const [items, user] = await Promise.all([listCatalogs(), getGithubNotesUser()])
  return <CatalogGallery items={items} canEdit={!!user && isAllowedGithubLogin(user.login)} />
}
