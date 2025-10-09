"use client";

import type React from "react";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Upload, FileText, Download, Eye, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { extractFileContent, validateFile } from "@/lib/cohere";

export function DocumentGenerator() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);


  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file using the utility function
      const validation = validateFile(file);
      if (!validation.valid) {
        toast({
          title: "Invalid file",
          description: validation.error,
          variant: "destructive",
        });
        return;
      }

      setUploadedFile(file);
      toast({
        title: "Template uploaded",
        description: `${file.name} has been uploaded successfully`,
      });
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      // Validate file using the utility function
      const validation = validateFile(file);
      if (!validation.valid) {
        toast({
          title: "Invalid file",
          description: validation.error,
          variant: "destructive",
        });
        return;
      }

      setUploadedFile(file);
      toast({
        title: "Template uploaded",
        description: `${file.name} has been uploaded successfully`,
      });
    }
  };

  const generateDocument = async () => {
    if (!uploadedFile || !description.trim()) {
      toast({
        title: "Missing requirements",
        description: "Please upload a template and provide a description",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);

    try {
      // Extract content from uploaded file
      const templateContent = await extractFileContent(uploadedFile);
      
      // Generate document using Cohere API
      const result = {
        template: templateContent,
        description: description,
        fileName: uploadedFile.name.replace(/\.(docx|txt|md|html|pdf)$/i, ""),
      };

      const res = await fetch ("/api/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
    });
      
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to generate PDF");
      }

      //Get PDF as a Blob, make a preview URL, and download
      const blob = await res.blob();

      //Clean up old URL if it exists
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      const nextUrl = URL.createObjectURL(blob);
      setPdfUrl(nextUrl);

      //Trigger download
      const a = document.createElement("a");
      a.href = nextUrl;
      a.download = `${result.fileName || "document"}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      toast({
        title: "PDF generated",
        description: "Your PDF has been downloaded and is available for preview.",
      });
    } catch (error) {
      console.error("Document generation error:", error);
      const msg = error instanceof Error ? error.message : "Unknown error occurred";
      toast({
        title: "Generation failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };


  const exportDocument = () => {
    if (!pdfUrl) return;
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = `generated-document-${Date.now()}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    toast({
      title: "Document exported",
      description: "Your document has been downloaded successfully",
    });
  };


  const resetForm = () => {
    setUploadedFile(null);
    setDescription("");
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-balance mb-4">
          Document Generator
        </h1>
        <p className="text-xl text-muted-foreground text-balance max-w-2xl mx-auto">
          Upload your template, add your description, and generate professional
          documents instantly
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Column - Input Section */}
        <div className="space-y-6">
          {/* Step 1: Upload Template */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Step 1: Upload Template
              </CardTitle>
              <CardDescription>
                Upload a document template (.docx, .txt, .md, .html, .pdf)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-accent transition-colors cursor-pointer"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx,.txt,.md,.html,.pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                {uploadedFile ? (
                  <div className="space-y-2">
                    <FileText className="h-12 w-12 mx-auto text-accent" />
                    <p className="font-medium">{uploadedFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(uploadedFile.size / 1024).toFixed(1)} KB
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetForm();
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                    <p className="font-medium">
                      Click to upload or drag and drop
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Supports .docx, .txt, .md, .html, .pdf files
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 2: Description */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Step 2: Add Description
              </CardTitle>
              <CardDescription>
                Describe the content you want to generate based on your template
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="description">Document Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what you want to generate... For example: 'Create a project proposal for a mobile app development project with timeline, budget, and team requirements.'"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  className="resize-none"
                />
                <p className="text-sm text-muted-foreground">
                  {description.length}/1000 characters
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Generate Button */}
          <Button
            onClick={generateDocument}
            disabled={!uploadedFile || !description.trim() || isGenerating}
            className="w-full h-12 text-lg"
            size="lg"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <FileText className="h-5 w-5 mr-2" />
                Generate PDF
              </>
            )}
          </Button>
        </div>

        {/* Right Column - Output Section */}
        <div className="space-y-6">
          <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Generated PDF
              </span>
              {pdfUrl && (
                <div className="flex gap-2">
                  <Button variant="default" size="sm" onClick={exportDocument}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              )}
            </CardTitle>
            <CardDescription>Your generated PDF will appear here</CardDescription>
          </CardHeader>

          <CardContent className="h-[600px]">
            {pdfUrl ? (
              <iframe
                src={pdfUrl}
                title="Generated PDF"
                className="w-full h-full rounded-md border"
              />
            ) : (
              <div className="h-full flex items-center justify-center text-center">
                <div className="space-y-4">
                  <FileText className="h-16 w-16 mx-auto text-muted-foreground" />
                  <div>
                    <p className="font-medium text-muted-foreground">
                      No PDF generated yet
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Upload a template and add a description to get started
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>

          </Card>
        </div>
      </div>
    </div>
  );
}
