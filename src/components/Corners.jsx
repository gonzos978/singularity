export default function Corners({ color = 'rgba(212,175,55,.35)', size = 20, offset = 22 }) {
  return (
    <>
      {[[-1,-1],[1,-1],[-1,1],[1,1]].map(([h,v], i) => (
        <div key={i} style={{
          position: 'absolute',
          [h < 0 ? 'left' : 'right']: offset,
          [v < 0 ? 'top'  : 'bottom']: offset,
          width: size, height: size,
          borderLeft:   h < 0 ? `2px solid ${color}` : undefined,
          borderRight:  h > 0 ? `2px solid ${color}` : undefined,
          borderTop:    v < 0 ? `2px solid ${color}` : undefined,
          borderBottom: v > 0 ? `2px solid ${color}` : undefined,
          pointerEvents: 'none',
        }} />
      ))}
    </>
  )
}
