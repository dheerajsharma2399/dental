declare module 'pdfkit' {
  interface PDFDocumentOptions {
    compress?: boolean;
    info?: {
      Title?: string;
      Author?: string;
      Subject?: string;
      Keywords?: string;
      Creator?: string;
      Producer?: string;
      CreationDate?: Date;
      ModDate?: Date;
    };
    userPassword?: string;
    ownerPassword?: string;
    permissions?: {
      printing?: string;
      modifying?: boolean;
      copying?: boolean;
      annotating?: boolean;
      fillingForms?: boolean;
      contentAccessibility?: boolean;
      documentAssembly?: boolean;
    };
    pdfVersion?: string;
    autoFirstPage?: boolean;
    size?: string | [number, number];
    margin?: number;
    margins?: {
      top: number;
      bottom: number;
      left: number;
      right: number;
    };
    layout?: 'portrait' | 'landscape';
    bufferPages?: boolean;
  }

  interface PDFTextOptions {
    lineBreak?: boolean;
    width?: number;
    height?: number;
    ellipsis?: boolean | string;
    columns?: number;
    columnGap?: number;
    indent?: number;
    paragraphGap?: number;
    lineGap?: number;
    wordSpacing?: number;
    characterSpacing?: number;
    fill?: boolean;
    stroke?: boolean;
    link?: string;
    underline?: boolean;
    strike?: boolean;
    continued?: boolean;
    features?: string[];
    align?: 'left' | 'center' | 'right' | 'justify';
    baseline?: number | 'svg' | 'hanging' | 'top' | 'bottom' | 'middle';
    goTo?: any;
    destination?: string;
  }

  interface PDFImageOptions {
    fit?: [number, number];
    width?: number;
    height?: number;
    scale?: number;
    cover?: [number, number];
    align?: 'left' | 'center' | 'right';
    valign?: 'top' | 'center' | 'bottom';
    x?: number;
    y?: number;
    goTo?: any;
    destination?: string;
  }

  interface PDFRectOptions {
    fill?: string | boolean;
    stroke?: string | boolean;
    fillAndStroke?: string;
    lineWidth?: number;
    opacity?: number;
    fillOpacity?: number;
    strokeOpacity?: number;
    lineJoin?: 'miter' | 'round' | 'bevel';
    lineCap?: 'butt' | 'round' | 'square';
    dash?: {
      length?: number;
      space?: number;
    };
  }

  interface PDFLineOptions {
    lineWidth?: number;
    lineCap?: 'butt' | 'round' | 'square';
    lineJoin?: 'miter' | 'round' | 'bevel';
    dash?: {
      length?: number;
      space?: number;
    };
    opacity?: number;
    strokeOpacity?: number;
  }

  class PDFDocument {
    constructor(options?: PDFDocumentOptions);
    
    // Text methods
    text(text: string, x?: number, y?: number, options?: PDFTextOptions): this;
    text(text: string, options?: PDFTextOptions): this;
    fontSize(size: number): this;
    font(font: string): this;
    font(font: string, size: number): this;
    fillColor(color: string): this;
    strokeColor(color: string): this;
    
    // Image methods
    image(src: string | Buffer, x?: number, y?: number, options?: PDFImageOptions): this;
    image(src: string | Buffer, options?: PDFImageOptions): this;
    
    // Drawing methods
    rect(x: number, y: number, width: number, height: number): this;
    roundedRect(x: number, y: number, width: number, height: number, cornerRadius: number): this;
    circle(x: number, y: number, radius: number): this;
    ellipse(x: number, y: number, radiusX: number, radiusY: number): this;
    polygon(...points: number[][]): this;
    path(path: string): this;
    
    // Line methods
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number): this;
    quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): this;
    
    // Style methods
    fill(color?: string): this;
    stroke(color?: string): this;
    fillAndStroke(fillColor?: string, strokeColor?: string): this;
    lineWidth(width: number): this;
    lineCap(style: 'butt' | 'round' | 'square'): this;
    lineJoin(style: 'miter' | 'round' | 'bevel'): this;
    opacity(opacity: number): this;
    fillOpacity(opacity: number): this;
    strokeOpacity(opacity: number): this;
    
    // Page methods
    addPage(options?: PDFDocumentOptions): this;
    switchToPage(pageIndex: number): this;
    
    // Position methods
    x: number;
    y: number;
    moveDown(lines?: number): this;
    moveUp(lines?: number): this;
    
    // Document methods
    pipe(stream: NodeJS.WritableStream): this;
    end(): void;
    
    // Info methods
    info: {
      Title?: string;
      Author?: string;
      Subject?: string;
      Keywords?: string;
      Creator?: string;
      Producer?: string;
      CreationDate?: Date;
      ModDate?: Date;
    };
    
    // Page info
    page: {
      width: number;
      height: number;
      margins: {
        top: number;
        bottom: number;
        left: number;
        right: number;
      };
    };
    
    // Events
    on(event: 'pageAdded', callback: (page: any) => void): this;
    on(event: 'data', callback: (chunk: Buffer) => void): this;
    on(event: 'end', callback: () => void): this;
    on(event: 'error', callback: (error: Error) => void): this;
  }

  export = PDFDocument;
}