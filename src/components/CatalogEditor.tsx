'use client'

import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import groups from '../../data/machine_categories.json'
import type { Catalog, Details, Visibility } from '@/utils/catalogs'

const controls = 'mt-1 block w-full min-w-0 border border-line-strong bg-surface px-2 py-2 text-base font-normal text-ink focus:ring-2 focus:ring-brand'
const standard = new Set(Object.values(groups).flat())

type Props = {
  item: Catalog
  categories: string[]
  onCancel: () => void
  onSave: (values: Details) => void
  onDelete: () => void
  saving: boolean
  setSaving: (saving: boolean) => void
}

export default function CatalogEditor({ item, categories, onCancel, onSave, onDelete, saving, setSaving }: Props) {
  const { maker, model, category = '', version, comment, visibility = 'public' } = item
  const before: Details = { maker, model, category, version, comment, visibility }
  const [values, setValues] = useState(before)
  const [error, setError] = useState('')
  const extras = categories.filter(name => !standard.has(name))
  const set = (key: keyof Details, value: string) => setValues(old => ({ ...old, [key]: value }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/api/catalogs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.frontId || item.id, before, after: values }),
      })
      if (!response.ok) {
        const messages: Record<number, string> = {
          400: '各項目の文字数を確認してください。',
          401: 'ログインの期限が切れました。再度ログインしてください。',
          403: 'このアカウントでは編集できません。',
          404: '掲載データが見つかりません。ページを再読み込みしてください。',
          409: '別の変更が保存されました。入力を控えてからページを再読み込みしてください。',
        }
        setError(messages[response.status] || '保存できませんでした。時間をおいて再試行してください。')
        return
      }
      const result = await response.json()
      onSave(result.details)
    } catch {
      setError('保存結果を確認できません。通信状態を確認し、再試行してください。')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (saving) return
    const name = [maker, model].filter(Boolean).join(' ') || 'このカタログ'
    if (!window.confirm(`「${name}」を削除しますか？\n\n表・裏の掲載データと、R2の画像を削除します。画像は元に戻せません。`)) return
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/api/catalogs', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.frontId || item.id, before }),
      })
      if (response.ok) return onDelete()
      const messages: Record<number, string> = {
        401: 'ログインの期限が切れました。再度ログインしてください。',
        403: 'このアカウントでは削除できません。',
        404: '既に削除されています。ページを再読み込みしてください。',
        409: '別の変更が保存されたため、削除しませんでした。ページを再読み込みしてください。',
        503: 'GitHubまたはR2の設定がないため、削除できません。',
      }
      setError(messages[response.status] || '削除が完了しませんでした。画像の一部だけ消えている場合があります。もう一度削除してください。')
    } catch {
      setError('削除結果を確認できません。ページを再読み込みして確認してください。')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="mt-4 text-sm" onSubmit={submit}>
      <fieldset className="min-w-0 space-y-3 font-bold" disabled={saving}>
        <label className="block">メーカー
          <input className={controls} maxLength={200} value={values.maker} onChange={e => set('maker', e.target.value)} />
        </label>
        <label className="block">型式
          <input className={controls} maxLength={300} value={values.model} onChange={e => set('model', e.target.value)} />
        </label>
        <div>
          <label className="block">種類
            <input className={controls} maxLength={200} placeholder="新しい種類も入力できます"
              value={values.category} onChange={e => set('category', e.target.value)} />
          </label>
          <select className={controls} aria-label="分野別の候補から選択" value=""
            onChange={e => set('category', e.target.value)}>
            <option value="" disabled>分野別の候補から選択</option>
            {extras.length > 0 && <optgroup label="追加された種類">
              {extras.map(name => <option key={name}>{name}</option>)}
            </optgroup>}
            {Object.entries(groups).map(([group, names]) => (
              <optgroup key={group} label={group}>
                {names.map(name => <option key={name}>{name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <label className="block">カタログバージョン
          <input className={controls} maxLength={200} value={values.version} onChange={e => set('version', e.target.value)} />
        </label>
        <label className="block">コメント
          <textarea className={controls} rows={4} maxLength={4000} value={values.comment} onChange={e => set('comment', e.target.value)} />
        </label>
        <fieldset>
          <legend>公開ラベル</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(['public', 'private'] as Visibility[]).map(name => (
              <label key={name} className="flex min-h-11 cursor-pointer items-center gap-2 border border-line-strong px-3 has-checked:border-brand has-checked:bg-band">
                <input type="radio" name="visibility" value={name} checked={values.visibility === name}
                  onChange={() => set('visibility', name)} className="size-4 accent-brand" />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-xs font-normal text-ink-2">
          {values.visibility === 'private'
            ? 'GitHubログイン中の編集者にだけ、サイト上で表示されます。表と裏は共通です。'
            : '保存するとコメントを含む変更が公開されます。表と裏は共通です。'}
        </p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary text-sm disabled:opacity-50" type="submit">{saving ? '処理中…' : values.visibility === 'private' ? '非公開で保存' : '保存して公開'}</button>
          <button className="cursor-pointer py-2 text-ink-2 hover:underline" type="button" onClick={onCancel}>キャンセル</button>
        </div>
        <div className="border-t border-line pt-4">
          <button type="button" onClick={remove}
            className="inline-flex cursor-pointer items-center gap-2 border border-danger px-3 py-2 text-danger hover:bg-band disabled:opacity-50">
            <Trash2 size={16} aria-hidden />カタログを削除
          </button>
        </div>
      </fieldset>
    </form>
  )
}
