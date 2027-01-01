'use client'

import { useState, type FormEvent } from 'react'
import groups from '../../data/machine_categories.json'
import type { Catalog, Details } from '@/utils/catalogs'

const controls = 'mt-1 block w-full min-w-0 border border-line-strong bg-surface px-2 py-2 text-base font-normal text-ink focus:ring-2 focus:ring-brand'
const standard = new Set(Object.values(groups).flat())

type Props = {
  item: Catalog
  categories: string[]
  onCancel: () => void
  onSave: (values: Details) => void
  saving: boolean
  setSaving: (saving: boolean) => void
}

export default function CatalogEditor({ item, categories, onCancel, onSave, saving, setSaving }: Props) {
  const { maker, model, category = '', version, comment } = item
  const before = { maker, model, category, version, comment }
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
        <p className="text-xs font-normal text-ink-2">保存するとコメントを含む変更が公開されます。表と裏は共通です。</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary text-sm disabled:opacity-50" type="submit">{saving ? '保存中…' : '保存して公開'}</button>
          <button className="cursor-pointer py-2 text-ink-2 hover:underline" type="button" onClick={onCancel}>キャンセル</button>
        </div>
      </fieldset>
    </form>
  )
}
