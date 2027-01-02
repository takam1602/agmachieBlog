import CatalogGallery from '@/components/CatalogGallery'
import { isGithubEditor } from '@/utils/githubNotesAuth'
import { listCatalogs } from '@/utils/catalogs'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'カタログ図書館',
  description: '表紙・裏表紙だけですが、農業機械のカタログを並べました。検索やソートができます。',
}

type Props = { searchParams: Promise<{ item?: string | string[] }> }

export default async function CatalogPage({ searchParams }: Props) {
  const [canEdit, { item }] = await Promise.all([isGithubEditor(), searchParams])
  // Filter on the server so private entries never reach a signed-out browser.
  const items = await listCatalogs(canEdit)
  return <CatalogGallery items={items} canEdit={canEdit} openId={typeof item === 'string' ? item : undefined} />
}
