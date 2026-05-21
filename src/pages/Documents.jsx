import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { FileText, Download, CheckCircle2, Clock, XCircle, PenTool, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/shared/PageHeader';
import SignatureModal from '@/components/documents/SignatureModal';
import { format } from 'date-fns';

export default function Documents() {
  const queryClient = useQueryClient();
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['Document'],
    queryFn: () => base44.entities.Document.list(),
  });

  const signDocumentMutation = useQueryClient();

  const handleSign = async (signatureData) => {
    try {
      const doc = await base44.entities.Document.get(selectedDocument.id);
      await base44.entities.Document.update(selectedDocument.id, {
        tenant_signed: true,
        tenant_signature_data: signatureData,
        status: doc.landlord_signed ? 'signed' : 'pending_signature',
        fully_signed_at: doc.landlord_signed ? new Date().toISOString() : null
      });
      queryClient.invalidateQueries({ queryKey: ['Document'] });
      setShowSignatureModal(false);
      setSelectedDocument(null);
    } catch (error) {
      console.error('Error signing document:', error);
    }
  };

  const handleDownload = (doc) => {
    if (!doc.pdf_base64) return;
    const linkSource = `data:application/pdf;base64,${doc.pdf_base64}`;
    const downloadLink = document.createElement('a');
    downloadLink.href = linkSource;
    downloadLink.download = `${doc.title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
    downloadLink.click();
  };

  const getStatusBadge = (status) => {
    const badges = {
      draft: <Badge variant="secondary">Draft</Badge>,
      pending_signature: <Badge className="bg-amber-100 text-amber-700"><Clock className="w-3 h-3 mr-1" /> Pending Signature</Badge>,
      signed: <Badge className="bg-green-100 text-green-700"><CheckCircle2 className="w-3 h-3 mr-1" /> Signed</Badge>,
      declined: <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" /> Declined</Badge>
    };
    return badges[status] || badges.draft;
  };

  const getIcon = (status) => {
    const icons = {
      draft: <FileText className="w-5 h-5 text-slate-400" />,
      pending_signature: <PenTool className="w-5 h-5 text-amber-600" />,
      signed: <CheckCircle2 className="w-5 h-5 text-green-600" />,
      declined: <XCircle className="w-5 h-5 text-red-600" />
    };
    return icons[status] || icons.draft;
  };

  const filteredDocs = documents.filter(doc => {
    if (activeTab === 'pending') return doc.status === 'pending_signature';
    if (activeTab === 'signed') return doc.status === 'signed';
    return true;
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader
        title="Documents"
        description="Manage and sign leases, notices, and other legal documents"
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All Documents</TabsTrigger>
          <TabsTrigger value="pending">Pending Signature</TabsTrigger>
          <TabsTrigger value="signed">Signed</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 gap-4">
        {filteredDocs.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No documents found</p>
            </CardContent>
          </Card>
        ) : (
          filteredDocs.map(doc => (
            <Card key={doc.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                      {getIcon(doc.status)}
                    </div>
                    <div>
                      <CardTitle className="text-base">{doc.title}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        {doc.document_type} • Created {format(new Date(doc.created_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(doc.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-xs text-muted-foreground space-y-1">
                    {doc.tenant_id && (
                      <p>Tenant ID: {doc.tenant_id}</p>
                    )}
                    {doc.property_id && (
                      <p>Property ID: {doc.property_id}</p>
                    )}
                    {doc.fully_signed_at && (
                      <p className="text-green-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Fully signed {format(new Date(doc.fully_signed_at), 'MMM d, yyyy')}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {doc.pdf_base64 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownload(doc)}
                        className="gap-1"
                      >
                        <Download className="w-3 h-3" />
                        Download
                      </Button>
                    )}
                    {doc.status === 'pending_signature' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedDocument(doc);
                          setShowSignatureModal(true);
                        }}
                        className="gap-1 bg-emerald-600 hover:bg-emerald-700"
                      >
                        <PenTool className="w-3 h-3" />
                        Sign
                      </Button>
                    )}
                    {doc.status === 'signed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-green-700 border-green-200"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Completed
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Signature Modal */}
      {selectedDocument && (
        <SignatureModal
          open={showSignatureModal}
          onOpenChange={() => {
            setShowSignatureModal(false);
            setSelectedDocument(null);
          }}
          onSign={handleSign}
          documentTitle={selectedDocument.title}
        />
      )}
    </div>
  );
}