import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Camera, Upload, X, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function PhotoIDCapture({ value, onChange, label = "Photo ID" }) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState(null);

  const handleFileSelect = async (file) => {
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a JPG or PNG image');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    setIsUploading(true);
    try {
      // Upload file
      const response = await base44.integrations.Core.UploadFile({ file });
      const fileUrl = response.file_url;
      
      onChange?.(fileUrl);
      setPreview(fileUrl);
    } catch (error) {
      console.error('Error uploading photo ID:', error);
      alert('Failed to upload photo. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleInputChange = async (e) => {
    const file = e.target.files[0];
    await handleFileSelect(file);
  };

  const handleCameraCapture = async () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleRemove = () => {
    onChange?.(null);
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      
      {value || preview ? (
        <Card className="overflow-hidden">
          <CardContent className="p-4">
            <div className="relative">
              <img 
                src={preview || value} 
                alt="Photo ID" 
                className="w-full h-48 object-cover rounded-lg"
              />
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2 h-8 w-8"
                onClick={handleRemove}
              >
                <X className="w-4 h-4" />
              </Button>
              <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                <Check className="w-3 h-3" /> Photo ID on file
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-24 flex flex-col gap-2 border-dashed"
            onClick={handleCameraCapture}
            disabled={isUploading}
          >
            <Camera className="w-6 h-6" />
            <span className="text-xs">Take Photo</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-24 flex flex-col gap-2 border-dashed"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            <Upload className="w-6 h-6" />
            <span className="text-xs">Upload Image</span>
          </Button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleInputChange}
      />
      
      <p className="text-xs text-muted-foreground">
        Upload or take a photo of tenant's government-issued ID (driver's license, passport, etc.)
      </p>
    </div>
  );
}