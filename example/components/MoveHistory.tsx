import React, { useEffect, useRef } from 'react';

interface MoveHistoryProps {
  moves: string[];
}

export function MoveHistory({ moves }: MoveHistoryProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [moves.length]);

  const pairs: [string, string | undefined][] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i]!, moves[i + 1]]);
  }

  return (
    <div className="move-history">
      <h3>Moves</h3>
      <div className="move-list">
        {pairs.map(([white, black], i) => (
          <React.Fragment key={i}>
            <span className="move-number">{i + 1}.</span>
            <span className="move-entry">{white}</span>
            <span className="move-entry">{black || ''}</span>
          </React.Fragment>
        ))}
      </div>
      <div ref={endRef} />
    </div>
  );
}
