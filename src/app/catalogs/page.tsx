import CatalogGallery from '@/components/CatalogGallery'
import { getGithubNotesUser, isAllowedGithubLogin } from '@/utils/githubNotesAuth'
import { listCatalogs } from '@/utils/catalogs'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'カタログライブラリー',
  description: '農業機械のカタログを画像で閲覧し、メーカーや型式から探せます。',
}

export default async function CatalogPage() {
  const [items, user] = await Promise.all([listCatalogs(), getGithubNotesUser()])
  return <CatalogGallery items={items} canEdit={!!user && isAllowedGithubLogin(user.login)} />
}
