import React, { useRef, useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, AlertCircle, PenTool } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SignatureModal({ open, onOpenChange, onSign, tenantName, documentTitle }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [signatureData, setSignatureData] = useState(null);
  const [error, setError] = useState('');
  const [context, setContext] = useState(null);

  useEffect(() => {
    if (open && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      setContext(ctx);
      
      // Set white background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, [open]);

  const getCoordinates = (e) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    if (e.touches) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    context.beginPath();
    context.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing || !context) return;
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    context.lineTo(x, y);
    context.stroke();
  };

  const stopDrawing = () => {
    if (isDrawing && context) {
      context.closePath();
      setIsDrawing(false);
    }
  };

  const clearSignature = () => {
    if (context && canvasRef.current) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      setSignatureData(null);
      setError('');
    }
  };

  const saveSignature = () => {
    if (!signatureData && !canvasRef.current) return;
    
    const dataUrl = canvasRef.current.toDataURL('image/png');
    setSignatureData(dataUrl);
  };

  const handleSign = () => {
    if (!fullName.trim()) {
      setError('Please enter your full legal name');
      return;
    }
    
    if (!signatureData) {
      // Capture current canvas state
      const dataUrl = canvasRef.current.toDataURL('image/png');
      // Check if canvas is mostly white (no signature)
      const canvas = canvasRef.current;
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      let nonWhitePixels = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) {
          nonWhitePixels++;
        }
      }
      if (nonWhitePixels < 1000) {
        setError('Please provide your signature in the box above');
        return;
      }
      setSignatureData(dataUrl);
    }

    onSign({
      signature_image: signatureData || canvasRef.current.toDataURL('image/png'),
      full_name: fullName.trim(),
      signed_at: new Date().toISOString()
    });
    
    // Reset
    setFullName('');
    setSignatureData(null);
    clearSignature();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenTool className="w-5 h-5" />
            Sign Document
          </DialogTitle>
          <DialogDescription>
            {documentTitle && <p className="text-sm text-muted-foreground mt-1">Document: {documentTitle}</p>}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive" className="bg-red-50 border-red-200">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <AlertDescription className="text-sm text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="fullName">Full Legal Name *</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full legal name"
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label>Your Signature *</Label>
            <div className="border-2 border-slate-200 rounded-lg overflow-hidden touch-none">
              <canvas
                ref={canvasRef}
                width={400}
                height={200}
                className="w-full cursor-crosshair bg-white"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Sign in the box above using your mouse or finger
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={clearSignature}
              className="flex-1"
            >
              Clear Signature
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={saveSignature}
              className="flex-1"
            >
              Preview Signature
            </Button>
          </div>

          {signatureData && (
            <div className="border rounded-lg p-2 bg-slate-50">
              <p className="text-xs text-muted-foreground mb-2">Signature Preview:</p>
              <img src={signatureData} alt="Signature preview" className="h-20 mx-auto" />
            </div>
          )}
        </div>

        <DialogFooter className="pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSign} className="gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Sign Document
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}