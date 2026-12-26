import React, { useEffect, useRef, useState } from 'react';

const WHATSAPP_NUMBER = '918756263490';
const PREFILLED_MESSAGE =
  'Hi, I found your website and I am interested in purchasing OT clothes and other products. Could you please share more details?';
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(PREFILLED_MESSAGE)}`;

const BUTTON_SIZE = 54;
const EDGE_MARGIN = 16;

export const WhatsAppFloatingButton: React.FC = () => {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const preventClickRef = useRef(false);

  const clampPos = (x: number, y: number) => {
    const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BUTTON_SIZE - EDGE_MARGIN);
    const maxY = Math.max(EDGE_MARGIN, window.innerHeight - BUTTON_SIZE - EDGE_MARGIN);
    return {
      x: Math.min(Math.max(EDGE_MARGIN, x), maxX),
      y: Math.min(Math.max(EDGE_MARGIN, y), maxY),
    };
  };

  useEffect(() => {
    const updateOnResize = () => {
      setPos((prev) => (prev ? clampPos(prev.x, prev.y) : null));
    };
    window.addEventListener('resize', updateOnResize);
    return () => window.removeEventListener('resize', updateOnResize);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const currentX = pos?.x ?? rect.left;
    const currentY = pos?.y ?? rect.top;

    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: currentX,
      origY: currentY,
      moved: false,
    };
    preventClickRef.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (!state.moved && Math.hypot(dx, dy) > 6) {
      state.moved = true;
      preventClickRef.current = true;
      setDragging(true);
    }
    if (state.moved) {
      setPos(clampPos(state.origX + dx, state.origY + dy));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
    setDragging(false);
    if (state.moved) {
      setTimeout(() => {
        preventClickRef.current = false;
      }, 50);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (preventClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const style: React.CSSProperties = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px` }
    : { right: '20px', bottom: '20px' };

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Hardik Enterprises on WhatsApp"
      title="Chat on WhatsApp (drag to move)"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleClick}
      style={style}
      className={`fixed z-50 flex h-[54px] w-[54px] touch-none select-none items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_6px_20px_rgba(37,211,102,0.4)] transition-shadow hover:shadow-[0_8px_24px_rgba(37,211,102,0.55)] focus:outline-none focus:ring-4 focus:ring-[#25D366]/40 ${
        dragging ? 'cursor-grabbing scale-105' : 'cursor-grab'
      }`}
    >
      <svg
        viewBox="0 0 32 32"
        className="h-7 w-7 fill-current"
        aria-hidden="true"
      >
        <path d="M16.004 2.667C8.64 2.667 2.671 8.636 2.671 16c0 2.353.615 4.651 1.783 6.678L2.56 29.333l6.824-1.79A13.27 13.27 0 0 0 16.004 29.333c7.363 0 13.332-5.969 13.332-13.333 0-7.364-5.969-13.333-13.332-13.333zm7.775 18.894c-.329.926-1.915 1.771-2.641 1.88-.698.104-1.582.148-2.551-.161-.587-.187-1.34-.435-2.307-.852-4.059-1.753-6.709-5.844-6.912-6.114-.202-.27-1.648-2.192-1.648-4.181 0-1.99 1.042-2.968 1.412-3.373.37-.405.808-.506 1.077-.506.27 0 .539.003.775.014.248.012.581-.094.909.693.337.808 1.145 2.797 1.246 3 .101.202.168.438.034.708-.135.27-.202.438-.404.674-.202.236-.425.527-.606.708-.202.202-.413.421-.177.826.236.404 1.049 1.73 2.253 2.803 1.547 1.38 2.851 1.808 3.255 2.011.404.202.64.168.876-.101.236-.27 1.01-1.179 1.28-1.583.27-.404.539-.337.909-.202.37.135 2.357 1.112 2.761 1.314.404.202.673.303.774.472.101.168.101.976-.228 1.902z" />
      </svg>
    </a>
  );
};
