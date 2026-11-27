import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ModalOverlay({ children, onClose }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      {children}
    </div>,
    document.body,
  );
}
