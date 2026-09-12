import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { 
  Stamp, Upload, RotateCcw, CheckCircle2, ShieldCheck, Download, 
  FileText, Receipt, Sparkles, AlertCircle, Check, Tag
} from 'lucide-react';
import { 
  generateOfficialStampDataUrl, 
  generatePaidStampDataUrl,
  getCustomStampImage, 
  setCustomStampImage,
  getCustomPaidStampImage,
  setCustomPaidStampImage
} from '../utils/stampGenerator';
import { generateReceiptPDF, generateMonthlyReportPDF } from '../utils/pdfGenerator';

interface StampModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const StampModal: React.FC<StampModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'agency' | 'paid'>('agency');
  
  // Agency Stamp State
  const [stampPreviewUrl, setStampPreviewUrl] = useState<string>('');
  const [hasCustomStamp, setHasCustomStamp] = useState<boolean>(false);
  const [includeSignature, setIncludeSignature] = useState<boolean>(true);
  const [stampColor, setStampColor] = useState<string>('#133987');

  // Paid Stamp State
  const [paidPreviewUrl, setPaidPreviewUrl] = useState<string>('');
  const [hasCustomPaidStamp, setHasCustomPaidStamp] = useState<boolean>(false);
  const [paidColor, setPaidColor] = useState<string>('#c51d24');
  const [paidText, setPaidText] = useState<string>('PAYÉ');

  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const refreshAgencyPreview = () => {
    const custom = getCustomStampImage();
    setHasCustomStamp(!!custom);
    if (custom) {
      setStampPreviewUrl(custom);
    } else {
      const url = generateOfficialStampDataUrl({
        agencyName: 'COUMBA FONDE IMMO',
        rccm: 'RC : SN-DKR.2014-A-193003',
        ninea: 'NINEA : 005265071',
        phone: '+221 551 96 83',
        includeSignature,
        color: stampColor
      });
      setStampPreviewUrl(url);
    }
  };

  const refreshPaidPreview = () => {
    const custom = getCustomPaidStampImage();
    setHasCustomPaidStamp(!!custom);
    if (custom) {
      setPaidPreviewUrl(custom);
    } else {
      const url = generatePaidStampDataUrl({
        text: paidText,
        agencyName: 'COUMBA FONDE IMMO',
        phone: '+221 551 96 83',
        color: paidColor,
        date: new Date().toLocaleDateString('fr-FR')
      });
      setPaidPreviewUrl(url);
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshAgencyPreview();
      refreshPaidPreview();
    }
  }, [isOpen, includeSignature, stampColor, paidColor, paidText]);

  // Agency stamp upload
  const handleAgencyUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner un fichier image valide (PNG ou JPG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setCustomStampImage(dataUrl);
        setHasCustomStamp(true);
        setStampPreviewUrl(dataUrl);
        setUploadMessage("Votre cachet d'agence personnalisé a été enregistré !");
        setTimeout(() => setUploadMessage(null), 4000);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetAgencyToDefault = () => {
    if (window.confirm("Voulez-vous rétablir le cachet officiel COUMBA FONDE IMMO ?")) {
      setCustomStampImage(null);
      setHasCustomStamp(false);
      refreshAgencyPreview();
      setUploadMessage("Cachet officiel vectoriel de l'agence réinitialisé.");
      setTimeout(() => setUploadMessage(null), 3000);
    }
  };

  // Paid stamp upload
  const handlePaidUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner un fichier image valide (PNG ou JPG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setCustomPaidStampImage(dataUrl);
        setHasCustomPaidStamp(true);
        setPaidPreviewUrl(dataUrl);
        setUploadMessage("Votre cachet PAYÉ personnalisé a été enregistré !");
        setTimeout(() => setUploadMessage(null), 4000);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetPaidToDefault = () => {
    if (window.confirm("Voulez-vous rétablir le cachet PAYÉ vectoriel standard ?")) {
      setCustomPaidStampImage(null);
      setHasCustomPaidStamp(false);
      refreshPaidPreview();
      setUploadMessage("Cachet PAYÉ vectoriel réinitialisé.");
      setTimeout(() => setUploadMessage(null), 3000);
    }
  };

  // Download Stamp PNG
  const downloadStamp = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Tests
  const handleTestReceipt = () => {
    const dummyReceipt = {
      clientName: 'Moussa DIOP',
      bailleurName: 'Mme Fatou SOW',
      amount: 120000,
      prestations: 0,
      timbre: 1000,
      caution: 0,
      periodLabel: 'un mois de Janvier 2025',
      propertyAddress: 'Cité Bata Rufisque - Villa N° 45',
      date: new Date().toISOString().split('T')[0],
      includeStamp: true,
      includePaidStamp: true
    };
    generateReceiptPDF(dummyReceipt);
  };

  const handleTestReport = () => {
    const dummyReport = {
      chez: 'Mme Fatou SOW',
      mois: 'Janvier 2025',
      villaNumber: '137',
      totalPaye: 360000,
      totalCommission: 36000,
      totalRemettre: 324000,
      arreteSomme: 'TROIS CENT VINGT QUATRE MILLE FRANCS CFA',
      date: new Date().toISOString().split('T')[0],
      items: [
        { prenoms: 'Moussa', nom: 'DIOP', loyer: 120000, paye: 120000, nonPaye: 0 },
        { prenoms: 'Aminata', nom: 'FALL', loyer: 140000, paye: 140000, nonPaye: 0 },
        { prenoms: 'Ousmane', nom: 'SARR', loyer: 100000, paye: 100000, nonPaye: 0 },
      ],
      columns: [
        { id: 'prenoms', label: 'Prénoms', type: 'text' },
        { id: 'nom', label: 'Nom', type: 'text' },
        { id: 'loyer', label: 'Loyer', type: 'number' },
        { id: 'paye', label: 'Payé', type: 'number' },
        { id: 'nonPaye', label: 'Non Payé', type: 'number' }
      ],
      includeStamp: true,
      includePaidStamp: true
    };
    generateMonthlyReportPDF(dummyReport);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gestion des Cachets Officiels" maxWidth="max-w-4xl">
      <div className="space-y-6">
        {/* Navigation Tabs between Agency Stamp & PAYÉ Stamp */}
        <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('agency')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'agency'
                ? 'bg-blue-900 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Stamp size={18} className={activeTab === 'agency' ? 'text-blue-300' : 'text-slate-500'} />
            Cachet Officiel Agence
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-white/20 text-white">
              Coumba Fonde Immo
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('paid')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'paid'
                ? 'bg-red-700 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Tag size={18} className={activeTab === 'paid' ? 'text-red-200' : 'text-slate-500'} />
            Cachet « PAYÉ »
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-white/20 text-white">
              Quittance & Reçu
            </span>
          </button>
        </div>

        {uploadMessage && (
          <div className="p-3.5 bg-green-50 border border-green-200 rounded-xl text-green-800 text-sm flex items-center gap-2 font-medium">
            <CheckCircle2 size={18} className="text-green-600 shrink-0" />
            {uploadMessage}
          </div>
        )}

        {/* TAB 1: AGENCY STAMP */}
        {activeTab === 'agency' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-blue-900 via-blue-950 to-indigo-950 rounded-2xl p-5 text-white shadow-md">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center shrink-0 border border-white/20">
                  <Stamp size={24} className="text-blue-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold flex items-center gap-2">
                    COUMBA FONDE IMMO — Cachet Circulaire Officiel
                  </h3>
                  <p className="text-xs text-blue-200 leading-relaxed font-mono">
                    RC : SN-DKR.2014-A-193003 • NINEA : 005265071 • Tél : +221 551 96 83
                  </p>
                  <p className="text-xs text-blue-300">
                    Apposé au niveau de la signature de la Gérance sur toutes les quittances et bilans mensuels.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              {/* Stamp Visual Display */}
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-6 flex flex-col items-center justify-center relative shadow-inner min-h-[300px]">
                <div className="absolute top-3 left-4 flex items-center gap-1.5 text-xs font-bold text-slate-500">
                  <ShieldCheck size={16} className="text-blue-600" />
                  Aperçu Vectoriel Haute Définition
                </div>

                {stampPreviewUrl ? (
                  <div className="relative group p-2">
                    <img
                      src={stampPreviewUrl}
                      alt="Cachet Officiel COUMBA FONDE IMMO"
                      className="w-56 h-56 object-contain drop-shadow-md select-none transform hover:scale-105 transition-transform"
                    />
                  </div>
                ) : (
                  <div className="text-slate-400 text-sm">Chargement du cachet...</div>
                )}

                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => downloadStamp(stampPreviewUrl, 'Cachet_Officiel_Coumba_Fonde_Immo.png')}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-white border border-slate-300 hover:border-blue-500 hover:text-blue-700 text-slate-700 rounded-lg shadow-sm transition-all"
                  >
                    <Download size={14} />
                    Télécharger PNG transparent
                  </button>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {hasCustomStamp ? 'Image personnalisée' : 'Vectoriel officiel'}
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Mentions & Personnalisation
                </h4>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-1.5">
                  <div className="text-slate-600">
                    <span className="font-bold text-slate-800">Agence :</span> COUMBA FONDE IMMO
                  </div>
                  <div className="text-slate-600">
                    <span className="font-bold text-slate-800">RC :</span> SN-DKR.2014-A-193003
                  </div>
                  <div className="text-slate-600">
                    <span className="font-bold text-slate-800">NINEA :</span> 005265071
                  </div>
                  <div className="text-slate-600">
                    <span className="font-bold text-slate-800">Téléphone :</span> +221 551 96 83
                  </div>
                  <div className="text-slate-600">
                    <span className="font-bold text-slate-800">Lieu :</span> CITÉ GABON - BP 733 RUFISQUE / DAKAR
                  </div>
                </div>

                {!hasCustomStamp ? (
                  <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-700">
                        Apposer la signature cursive de la Gérante
                      </span>
                      <input
                        type="checkbox"
                        checked={includeSignature}
                        onChange={(e) => setIncludeSignature(e.target.checked)}
                        className="w-5 h-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                      />
                    </label>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">
                        Teinte d'encreur
                      </span>
                      <div className="flex gap-2">
                        {[
                          { name: 'Bleu officiel', hex: '#133987' },
                          { name: 'Bleu foncé', hex: '#0a235c' },
                          { name: 'Violet encreur', hex: '#2e1f6e' },
                          { name: 'Noir administratif', hex: '#1c1c1c' }
                        ].map((col) => (
                          <button
                            key={col.hex}
                            type="button"
                            onClick={() => setStampColor(col.hex)}
                            className={`w-6 h-6 rounded-full border-2 transition-all ${
                              stampColor === col.hex ? 'border-blue-600 scale-110 shadow-sm' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: col.hex }}
                            title={col.name}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertCircle size={16} className="text-amber-600" />
                      Cachet physique importé actif
                    </div>
                    <p>Votre image de cachet importée est active sur les PDF.</p>
                    <button
                      type="button"
                      onClick={handleResetAgencyToDefault}
                      className="mt-1 text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1.5 underline"
                    >
                      <RotateCcw size={14} /> Rétablir le cachet vectoriel officiel
                    </button>
                  </div>
                )}

                {/* Upload scan */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Vous avez un scan de votre tampon physique ?
                  </label>
                  <label className="w-full bg-white border border-slate-300 hover:border-blue-500 text-slate-700 hover:text-blue-700 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm">
                    <Upload size={15} />
                    <span>Importer le scan du tampon (PNG / JPG)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAgencyUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PAYÉ STAMP */}
        {activeTab === 'paid' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-red-800 via-red-900 to-rose-950 rounded-2xl p-5 text-white shadow-md">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center shrink-0 border border-white/20">
                  <Tag size={24} className="text-red-200" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold flex items-center gap-2">
                    Cachet Encreur « PAYÉ »
                  </h3>
                  <p className="text-xs text-red-100 leading-relaxed">
                    Cachet rectangulaire à double encadrement, incliné à effet tampon encreur physique. 
                    Il indique la mention <strong>PAYÉ</strong>, l'agence <strong>COUMBA FONDE IMMO</strong> et la date de paiement acquitté.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              {/* Paid Stamp Visual Display */}
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-6 flex flex-col items-center justify-center relative shadow-inner min-h-[300px]">
                <div className="absolute top-3 left-4 flex items-center gap-1.5 text-xs font-bold text-slate-500">
                  <Tag size={16} className="text-red-600" />
                  Aperçu Encreur Authentique
                </div>

                {paidPreviewUrl ? (
                  <div className="relative group p-2">
                    <img
                      src={paidPreviewUrl}
                      alt="Cachet PAYÉ Coumba Fonde Immo"
                      className="w-64 h-36 object-contain drop-shadow-md select-none transform hover:scale-105 transition-transform"
                    />
                  </div>
                ) : (
                  <div className="text-slate-400 text-sm">Chargement du cachet PAYÉ...</div>
                )}

                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => downloadStamp(paidPreviewUrl, 'Cachet_PAYE_Coumba_Fonde_Immo.png')}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-white border border-slate-300 hover:border-red-500 hover:text-red-700 text-slate-700 rounded-lg shadow-sm transition-all"
                  >
                    <Download size={14} />
                    Télécharger PNG transparent
                  </button>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {hasCustomPaidStamp ? 'Image personnalisée' : 'Vectoriel authentique'}
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Options du Cachet PAYÉ
                </h4>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Texte principal du cachet
                    </label>
                    <input
                      type="text"
                      value={paidText}
                      onChange={(e) => setPaidText(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-black text-red-700 uppercase"
                      placeholder="PAYÉ"
                    />
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      Couleur de l'encreur
                    </span>
                    <div className="flex gap-2">
                      {[
                        { name: 'Rouge encreur', hex: '#c51d24' },
                        { name: 'Rouge carmin', hex: '#991b1b' },
                        { name: 'Vert quittance', hex: '#15803d' },
                        { name: 'Bleu officiel', hex: '#133987' },
                        { name: 'Noir administratif', hex: '#1c1c1c' }
                      ].map((col) => (
                        <button
                          key={col.hex}
                          type="button"
                          onClick={() => setPaidColor(col.hex)}
                          className={`w-6 h-6 rounded-full border-2 transition-all ${
                            paidColor === col.hex ? 'border-red-600 scale-110 shadow-sm' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: col.hex }}
                          title={col.name}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {hasCustomPaidStamp && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertCircle size={16} className="text-amber-600" />
                      Cachet PAYÉ physique importé actif
                    </div>
                    <button
                      type="button"
                      onClick={handleResetPaidToDefault}
                      className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1.5 underline"
                    >
                      <RotateCcw size={14} /> Rétablir le cachet PAYÉ vectoriel
                    </button>
                  </div>
                )}

                {/* Upload scan */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Importer un tampon PAYÉ spécifique
                  </label>
                  <label className="w-full bg-white border border-slate-300 hover:border-red-500 text-slate-700 hover:text-red-700 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm">
                    <Upload size={15} />
                    <span>Téléverser mon tampon PAYÉ (PNG / JPG)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePaidUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Test Section */}
        <div className="border-t border-slate-200 pt-5">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Tester l'impression PDF avec les 2 cachets
          </h4>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleTestReceipt}
              className="bg-blue-50 text-blue-800 hover:bg-blue-100 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors border border-blue-200 shadow-sm"
            >
              <Receipt size={16} className="text-blue-600" />
              Télécharger Quittance test (Cachet Agence + Cachet PAYÉ)
            </button>
            <button
              type="button"
              onClick={handleTestReport}
              className="bg-purple-50 text-purple-800 hover:bg-purple-100 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors border border-purple-200 shadow-sm"
            >
              <FileText size={16} className="text-purple-600" />
              Télécharger Bilan test (Cachet Gérante + Cachet PAYÉ sous Bailleur)
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-900 hover:bg-black text-white font-bold px-6 py-2.5 rounded-xl text-sm transition-all shadow-md"
          >
            Fermer et Appliquer
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default StampModal;

