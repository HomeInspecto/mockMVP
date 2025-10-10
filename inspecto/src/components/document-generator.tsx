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
import { Upload, FileText, Download, Eye, Loader2, Mic, Square } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { extractFileContent, validateFile } from "@/lib/cohere";

export function DocumentGenerator() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  //for audio stuff
  const [transcript, setTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);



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
      
    const descriptionCombined = transcript
      ? `${description}\n\nVoice Notes:\n${transcript}`
      : description;

    const result = {
      template: templateContent,
      description: descriptionCombined,
      fileName: uploadedFile.name.replace(/\.(docx|txt|md|html|pdf)$/i, ""),
    };

      const res = await fetch ("/api/generatepdf", {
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

  const startRecording = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' });
    chunksRef.current = [];
    mr.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    mr.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
      await sendToTranscribe(blob);
      // stop all tracks on the stream to release the mic
      stream.getTracks().forEach(t => t.stop());
    };
    mediaRecorderRef.current = mr;
    mr.start();
    setIsRecording(true);
    toast({ title: "Recording", description: "Voice recording started…" });
  } catch (e) {
    console.error(e);
    toast({ title: "Microphone error", description: "Unable to access microphone.", variant: "destructive" });
  }
};

const stopRecording = () => {
  const mr = mediaRecorderRef.current;
  if (mr && mr.state !== 'inactive') {
    mr.stop();
    setIsRecording(false);
    toast({ title: "Recording stopped", description: "Transcribing audio…" });
  }
};

const sendToTranscribe = async (blob: Blob) => {
  try {
    const fd = new FormData();
    fd.append('audio', blob, 'voice.webm');

    const res = await fetch('/api/transcribe', {
      method: 'POST',
      body: fd,
    });

    if (!res.ok) {
      const msg = await res.json().catch(() => ({}));
      throw new Error(msg.error || 'Transcription failed');
    }
    const data = await res.json();
    const incoming = (data?.text || '').trim();
    if (incoming) {
      setTranscript(prev => (prev ? `${prev}\n${incoming}` : incoming));
      toast({ title: "Transcribed", description: "Voice notes were added." });
    } else {
      toast({ title: "No speech detected", description: "Try speaking closer to the mic." });
    }
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'Failed to transcribe';
    toast({ title: "Transcription error", description: errorMessage, variant: "destructive" });
  }
};


  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-balance mb-4">
          Home Inspection Report Generator
        </h1>
        <p className="text-xl text-muted-foreground text-balance max-w-2xl mx-auto">
          Upload your template, add your description, record your voice description, and generate home inspection report
         instantly.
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

          {/* Step 3: Voice Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mic className="h-5 w-5" />
                Step 3: Voice Notes (Optional)
              </CardTitle>
              <CardDescription>
                Record a short voice note. We’ll transcribe it and include it with your typed notes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                {!isRecording ? (
                  <Button variant="secondary" onClick={startRecording}>
                    <Mic className="h-4 w-4 mr-2" />
                    Start Recording
                  </Button>
                ) : (
                  <Button variant="destructive" onClick={stopRecording}>
                    <Square className="h-4 w-4 mr-2" />
                    Stop & Transcribe
                  </Button>
                )}
                {transcript && (
                  <span className="text-sm text-muted-foreground">
                    Transcript length: {transcript.length} chars
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="transcript">Transcript (editable)</Label>
                <Textarea
                  id="transcript"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  rows={4}
                  placeholder="Your voice transcript will appear here…"
                  className="resize-none"
                />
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
