'use client';

import React, { useState, useCallback } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import { Check, X } from 'lucide-react';

interface ImageEditorProps {
  image: string;
  onSave: (croppedAreaPixels: Area) => void;
  onCancel: () => void;
}

export default function ImageEditor({ image, onSave, onCancel }: ImageEditorProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const onCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4">
      <div className="flex justify-between p-4 text-white">
        <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full"><X/></button>
        <span className="font-semibold">Editor Potong</span>
        <button onClick={() => croppedAreaPixels && onSave(croppedAreaPixels)} className="p-2 hover:bg-white/10 rounded-full text-accent"><Check/></button>
      </div>
      
      <div className="relative flex-1">
        <Cropper
          image={image}
          crop={crop}
          zoom={zoom}
          aspect={1}
          onCropChange={setCrop}
          onCropComplete={onCropComplete}
          onZoomChange={setZoom}
        />
      </div>

      <div className="p-4 bg-surface rounded-b-2xl">
        <input
          type="range"
          value={zoom}
          min={1}
          max={3}
          step={0.1}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="w-full accent-accent"
        />
        <p className="text-xs text-muted text-center mt-2">Sesuaikan Zoom (Pinch/Scroll)</p>
      </div>
    </div>
  );
}
