'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ForceGraph3D, { type ForceGraphMethods } from 'react-force-graph-3d'
import * as THREE from 'three'
import SpriteText from 'three-spritetext'
import { linkTypes, nodeTypes, type NodeType, type World, type WorldLink, type WorldNode } from '@/data/worldTypes'

type GNode = WorldNode & { x?: number, y?: number, z?: number }
type GLink = Omit<WorldLink, 'source' | 'target'> & { source: string | GNode, target: string | GNode, from: string, to: string }

type Props = {
  world: World
  isVisible: (node: WorldNode) => boolean
  isLinkVisible: (link: { source: string, target: string, year?: number }) => boolean
  selected: string | null
  onSelect: (id: string | null) => void
  /** 操作前のプレビュー。ゆっくり回転させる。 */
  preview?: boolean
}

const geometries: Record<NodeType, THREE.BufferGeometry> = {
  company: new THREE.SphereGeometry(8, 24, 16),
  brand: new THREE.TorusKnotGeometry(4.2, 1.5, 64, 8),
  machine: new THREE.BoxGeometry(7, 7, 7),
  tech: new THREE.CylinderGeometry(6, 6, 5, 6),
  engine: new THREE.OctahedronGeometry(5.5),
  factory: new THREE.CylinderGeometry(4.5, 4.5, 9, 20),
  event: new THREE.TetrahedronGeometry(7.5),
}

type Point = { x?: number, y?: number, z?: number }

function placeLine(line: THREE.Line, start: Point, end: Point) {
  const position = line.geometry.getAttribute('position') as THREE.BufferAttribute
  position.setXYZ(0, start.x ?? 0, start.y ?? 0, start.z ?? 0)
  position.setXYZ(1, end.x ?? 0, end.y ?? 0, end.z ?? 0)
  position.needsUpdate = true
  line.geometry.computeBoundingSphere()
  line.computeLineDistances()
  // 位置を自前で更新した線は、ライブラリが非表示のままにする。
  line.visible = true
}

export default function WorldGraph({ world, isVisible, isLinkVisible, selected, onSelect, preview }: Props) {
  const graph = useRef<ForceGraphMethods<GNode, GLink> | undefined>(undefined)
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ width: number, height: number } | null>(null)
  const [ready, setReady] = useState(false)

  // ライブラリが座標などを書き込むため、元データを複製して渡す。
  const data = useMemo(() => ({
    nodes: world.nodes.map(node => ({ ...node })) as GNode[],
    links: world.links.map(link => ({ ...link, from: link.source, to: link.target })) as GLink[],
  }), [world])

  const near = useMemo(() => {
    if (!selected) return null
    const ids = new Set([selected])
    for (const link of world.links) {
      if (link.source === selected) ids.add(link.target)
      if (link.target === selected) ids.add(link.source)
    }
    return ids
  }, [selected, world])

  useEffect(() => {
    const element = box.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setSize({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // 画面外では描画を止める。
  useEffect(() => {
    if (!ready) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) graph.current?.resumeAnimation()
      else graph.current?.pauseAnimation()
    })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [ready])

  useEffect(() => {
    if (!ready) return
    const controls = graph.current?.controls() as { autoRotate?: boolean, autoRotateSpeed?: number } | undefined
    if (!controls) return
    controls.autoRotate = Boolean(preview) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    controls.autoRotateSpeed = 0.6
  }, [preview, ready])

  useEffect(() => {
    if (!ready) return
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900
    const node = selected && data.nodes.find(item => item.id === selected)
    if (!node) {
      // 余白が大きく取られるため、負の余白で図を大きく見せる。
      graph.current?.zoomToFit(duration, -0.1 * box.current!.clientHeight)
      return
    }
    const { x = 0, y = 0, z = 0 } = node
    const ratio = 1 + 190 / (Math.hypot(x, y, z) || 1)
    graph.current?.cameraPosition({ x: x * ratio, y: y * ratio, z: z * ratio + 1 }, { x, y, z }, duration)
  }, [selected, data, ready])

  const nodeObject = useCallback((node: GNode) => {
    const dim = Boolean(near && !near.has(node.id))
    const { color } = nodeTypes[node.type]
    const group = new THREE.Group()
    const shape = new THREE.Mesh(geometries[node.type], new THREE.MeshLambertMaterial({
      color, transparent: dim, opacity: dim ? 0.15 : 1,
      emissive: color, emissiveIntensity: node.id === selected ? 0.7 : 0.15,
    }))
    shape.scale.setScalar(0.72)
    group.add(shape)
    const label = new SpriteText(node.name.replace(/^Challenger (?=\S)/, 'CH '), node.type === 'company' ? 6.5 : 4.4, dim ? 'rgba(255,255,255,0.18)' : '#ffffff')
    label.fontFace = '"Hiragino Sans", "Noto Sans JP", Meiryo, sans-serif'
    label.fontWeight = node.type === 'company' || node.id === selected ? '700' : '400'
    label.fontSize = 64
    label.material.depthWrite = false
    label.position.set(0, node.type === 'company' ? -10.5 : -7.5, 0)
    group.add(label)
    return group
  }, [near, selected])

  const isFocused = useCallback((link: GLink) => !selected || link.from === selected || link.to === selected, [selected])

  // 推定の関係は破線。標準の線は破線にできないため、自前の線に置き換える。
  const linkObject = useCallback((link: GLink) => {
    if (!link.estimated) return false as unknown as THREE.Object3D
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
    const line = new THREE.Line(geometry, new THREE.LineDashedMaterial({
      color: linkTypes[link.type].color, dashSize: 4, gapSize: 3, transparent: true, opacity: isFocused(link) ? 0.95 : 0.08,
    }))
    // 配置の計算が終わった後に作り直すと位置の更新が呼ばれないため、ここでも合わせる。
    if (typeof link.source === 'object' && typeof link.target === 'object') placeLine(line, link.source, link.target)
    return line
  }, [isFocused])

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      {size && <ForceGraph3D<GNode, GLink>
        ref={graph}
        width={size.width}
        height={size.height}
        graphData={data}
        backgroundColor="#0c120e"
        controlType="orbit"
        showNavInfo={false}
        enableNodeDrag={false}
        warmupTicks={220}
        cooldownTicks={0}
        onEngineStop={() => setReady(true)}
        nodeThreeObject={nodeObject}
        nodeVisibility={isVisible}
        nodeLabel={() => ''}
        linkVisibility={link => isLinkVisible({ source: link.from, target: link.to, year: link.year })}
        linkColor={link => isFocused(link) ? linkTypes[link.type].color : '#26302a'}
        linkOpacity={0.55}
        linkWidth={link => selected && isFocused(link) ? 1.4 : 0.5}
        linkDirectionalArrowLength={link => link.estimated || !isFocused(link) ? 0 : 4}
        linkDirectionalArrowRelPos={0.8}
        linkLabel={() => ''}
        linkThreeObject={linkObject}
        linkPositionUpdate={(object, { start, end }, link) => {
          if (!link.estimated) return false
          placeLine(object as THREE.Line, start, end)
          return true
        }}
        onNodeClick={node => onSelect(node.id)}
        onBackgroundClick={() => onSelect(null)}
      />}
    </div>
  )
}
