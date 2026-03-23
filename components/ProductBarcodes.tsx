import React, { useEffect, useCallback } from 'react';
import { Product } from '../types';
import { ArrowDownTrayIcon, PrinterIcon, ArchiveBoxArrowDownIcon } from './icons';

declare var JsBarcode: any;
declare var JSZip: any;

interface ProductBarcodesProps {
  products: Product[];
}

const ProductBarcodes: React.FC<ProductBarcodesProps> = ({ products }) => {
  useEffect(() => {
    products.forEach(product => {
      const element = document.getElementById(`barcode-${product.id}`);
      if (element) {
        try {
          JsBarcode(element, product.id, {
            format: "CODE128",
            displayValue: true,
            fontSize: 14,
            margin: 10,
          });
        } catch (e) {
          console.error(`Failed to generate barcode for ${product.id}`, e);
          // As a fallback, show the ID as text if JsBarcode fails
          element.innerHTML = `<p class="text-xs text-red-500">Error generating barcode. ID: ${product.id}</p>`;
        }
      }
    });
  }, [products]);

  const handleDownload = useCallback((productId: string, productName: string) => {
    const svgElement = document.getElementById(`barcode-${productId}`);
    if (!svgElement) {
        console.error('Barcode SVG element not found');
        alert('Could not download barcode. Element not found.');
        return;
    }

    const serializer = new XMLSerializer();
    let svgString = serializer.serializeToString(svgElement);

    if(!svgString.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)){
        svgString = svgString.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    
    const sanitizedName = productName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    a.download = `${sanitizedName}_${productId}.svg`;
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const handleDownloadAll = useCallback(async () => {
    const zip = new JSZip();
    
    products.forEach(product => {
        const svgElement = document.getElementById(`barcode-${product.id}`);
        if (svgElement) {
            const serializer = new XMLSerializer();
            let svgString = serializer.serializeToString(svgElement);
            if (!svgString.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
                svgString = svgString.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
            }
            const sanitizedName = product.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
            zip.file(`${sanitizedName}_${product.id}.svg`, svgString);
        }
    });

    try {
        const content = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = "product_barcodes.zip";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch(e) {
        console.error("Error generating zip file", e);
        alert("An error occurred while creating the zip file.");
    }
  }, [products]);


  return (
    <div>
        <div id="barcodes-to-print" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto p-1">
            {products.map(product => (
                <div key={product.id} className="p-4 bg-white border dark:bg-gray-700 dark:border-gray-600 rounded-lg text-center flex flex-col items-center justify-between">
                    <div className="w-full">
                        <p className="font-semibold text-gray-800 dark:text-gray-100 break-words mb-2">{product.name}</p>
                        <svg id={`barcode-${product.id}`} className="bg-white rounded w-full"></svg>
                    </div>
                    <button 
                        onClick={() => handleDownload(product.id, product.name)}
                        className="no-print mt-4 flex items-center justify-center space-x-2 w-full bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-200 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                    >
                        <ArrowDownTrayIcon className="h-5 w-5" />
                        <span>Download SVG</span>
                    </button>
                </div>
            ))}
        </div>
        <div className="mt-6 flex justify-end space-x-3 no-print">
            <button onClick={handleDownloadAll} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2">
                <ArchiveBoxArrowDownIcon className="h-5 w-5" />
                <span>Download All (ZIP)</span>
            </button>
            <button onClick={() => window.print()} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-secondary flex items-center space-x-2">
                <PrinterIcon className="h-5 w-5" />
                <span>Print Barcodes</span>
            </button>
        </div>
    </div>
  );
};

export default ProductBarcodes;