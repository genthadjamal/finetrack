import React, { useState } from 'react';
import Tesseract from 'tesseract.js';
import { Camera, Search, PlusCircle, Trash2, ArrowRight } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export function ReceiptScanner({ onProceed }) {
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [items, setItems] = useState([]);
  const [rawText, setRawText] = useState('');
  
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsScanning(true);
    setScanProgress(0);
    
    try {
      const result = await Tesseract.recognize(file, 'eng+ind', {
        logger: m => {
          if (m.status === 'recognizing text') {
            setScanProgress(Math.floor(m.progress * 100));
          }
        }
      });
      
      const text = result.data.text;
      setRawText(text);
      
      // Simple parsing: Look for lines that end with a number (possibly with commas/dots)
      const lines = text.split('\n');
      const parsedItems = [];
      
      const isPrice = (str) => /^[\d,.]+$/.test(str.trim());
      
      for (const line of lines) {
        if (line.trim() === '') continue;
        
        // Very basic receipt regex: usually Name followed by spaces followed by Price
        // Example: "Nasi Goreng  25.000"
        const match = line.match(/(.*?)\s+((?:\d{1,3}[.,])*\d+[,.]?\d*)$/);
        
        if (match) {
          const name = match[1].trim();
          let priceStr = match[2].replace(/,/g, '').replace(/\./g, '');
          // If price looks like "2500000" where it was "25.000,00", this might fail, 
          // but for simplistic parsing we strip non-digits.
          const price = parseFloat(priceStr.replace(/[^\d]/g, ''));
          
          if (name.length > 2 && price > 0 && !name.toLowerCase().includes('total')) {
            parsedItems.push({ id: uuidv4(), name: name.substring(0, 50), price });
          }
        }
      }
      
      if (parsedItems.length > 0) {
        setItems(parsedItems);
      } else {
        // Fallback if parsing completely fails but we want to show editor
        if (items.length === 0) {
           setItems([{ id: uuidv4(), name: '', price: 0 }]);
        }
      }
    } catch (err) {
      console.error('OCR Error:', err);
      // Give them one empty row to begin manually if it fails
      setItems([{ id: uuidv4(), name: '', price: 0 }]);
    } finally {
      setIsScanning(false);
    }
  };

  const addItem = () => {
    setItems([...items, { id: uuidv4(), name: '', price: 0 }]);
  };

  const updateItem = (id, field, value) => {
    setItems(items.map(i => i.id === id ? { ...i, [field]: value } : i));
  };

  const removeItem = (id) => {
    setItems(items.filter(i => i.id !== id));
  };

  const handleNext = () => {
    const validItems = items.filter(i => i.name.trim() !== '' && i.price > 0);
    onProceed(validItems);
  };

  return (
    <div className="glass-panel animate-slide-up">
      <h2 style={{ marginBottom: '8px' }}>Step 1: Parse Receipt</h2>
      <p className="text-secondary" style={{ marginBottom: '24px' }}>
        Upload a clear receipt image to automatically extract items, or manually log them below.
      </p>

      <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '250px' }}>
          <label 
            className="btn btn-primary" 
            style={{ display: 'flex', cursor: 'pointer', width: '100%', padding: '16px', border: '2px dashed rgba(255,255,255,0.5)', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)', boxShadow: 'none' }}
          >
            <Camera size={20} /> 
            {isScanning ? `Scanning... ${scanProgress}%` : 'Upload Receipt Image'}
            <input type="file" accept="image/*" style={{ display: 'none' }} disabled={isScanning} onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      <div className="glass-card" style={{ marginBottom: '24px', padding: '16px 24px' }}>
        <h3 style={{ marginBottom: '16px', fontSize: '1.05rem', color: 'var(--text-primary)' }}>Receipt Items</h3>
        
        {items.length === 0 && !isScanning ? (
           <p className="text-muted" style={{ textAlign: 'center', margin: '24px 0' }}>No items yet. Upload an image or add manually.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {items.map((item, index) => (
              <div key={item.id} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className="text-muted" style={{ width: '24px' }}>{index + 1}.</span>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Item Name" 
                  value={item.name}
                  onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                  style={{ flex: 2 }}
                />
                <input 
                  type="number" 
                  className="input-field" 
                  placeholder="Price" 
                  value={item.price || ''}
                  onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                  style={{ flex: 1 }}
                />
                <button className="btn-icon" onClick={() => removeItem(item.id)} style={{ color: 'var(--danger)' }}>
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
        
        <button className="btn" onClick={addItem} style={{ marginTop: '16px', background: 'transparent', border: '1px dashed var(--panel-border)', width: '100%' }}>
          <PlusCircle size={18} /> Add Row Manually
        </button>
      </div>

      <div style={{ textAlign: 'right' }}>
        <button 
          className="btn btn-primary" 
          onClick={handleNext}
          disabled={items.length === 0 || isScanning}
        >
          Assign Items <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
