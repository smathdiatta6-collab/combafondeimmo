import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { numberToWordsFrench } from './numberToWords';
import { drawOfficialStampOnPDF, drawPaidStampOnPDF } from './stampGenerator';

const addFooter = (doc: jsPDF, villaNumber: string = '...') => {
  try {
    const pageCount = (doc as any).internal.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const isA6 = pageWidth < 110; // A6 is 105mm wide
    
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(isA6 ? 6.5 : 8.5);
      doc.setTextColor(40, 40, 40);
      
      if (isA6) {
        doc.setFont('times', 'normal');
        const line1 = `CITE GABON RUFISQUE / VILLA N° ${villaNumber || '...'} BP 733 Rufisque`;
        doc.text(line1, pageWidth / 2, pageHeight - 7, { align: 'center' });
        doc.setFont('times', 'bold');
        const line2 = `RC : SN-DKR.2014-A-193003  •  NINEA : 005265071  •  Tél : +221 551 96 83`;
        doc.text(line2, pageWidth / 2, pageHeight - 3.5, { align: 'center' });
      } else {
        doc.setFont('times', 'normal');
        const line1 = `COUMBA FONDE IMMO — Cité Gabon Rufisque / Villa N° ${villaNumber || '...'} BP 733 Rufisque — coumbafonde@gmail.com`;
        doc.text(line1, pageWidth / 2, pageHeight - 9, { align: 'center' });
        doc.setFont('times', 'bold');
        const line2 = `RC : SN-DKR.2014-A-193003   •   NINEA : 005265071   •   Tél : +221 551 96 83`;
        doc.text(line2, pageWidth / 2, pageHeight - 4.5, { align: 'center' });
      }
      doc.setTextColor(0);
    }
  } catch (error) {
    console.error('Error adding footer:', error);
  }
};

const drawLogo = (doc: jsPDF, x: number, y: number, scale: number = 1, drawText: boolean = true) => {
  const orange = [249, 115, 22]; // #F97316
  const blue = [0, 33, 94];    // #00215E

  // Roof
  doc.setDrawColor(orange[0], orange[1], orange[2]);
  doc.setLineWidth(1.8 * scale);
  doc.line(x + (2 * scale), y + (10 * scale), x + (12 * scale), y + (2 * scale));
  doc.line(x + (12 * scale), y + (2 * scale), x + (22 * scale), y + (10 * scale));
  
  // Chimney
  doc.line(x + (17 * scale), y + (4.5 * scale), x + (17 * scale), y + (6.5 * scale));

  // C Shape and Bottom Line
  doc.setDrawColor(blue[0], blue[1], blue[2]);
  doc.setLineWidth(2.0 * scale);
  // Simplified C shape using lines and arcs
  doc.ellipse(x + (10 * scale), y + (13.5 * scale), 6 * scale, 5 * scale, 'S');
  doc.line(x + (16 * scale), y + (18.5 * scale), x + (33 * scale), y + (18.5 * scale));

  // Window
  doc.setFillColor(blue[0], blue[1], blue[2]);
  doc.rect(x + (8 * scale), y + (11 * scale), 2.2 * scale, 2.2 * scale, 'F');
  doc.rect(x + (10.8 * scale), y + (11 * scale), 2.2 * scale, 2.2 * scale, 'F');
  doc.rect(x + (8 * scale), y + (13.8 * scale), 2.2 * scale, 2.2 * scale, 'F');
  doc.rect(x + (10.8 * scale), y + (13.8 * scale), 2.2 * scale, 2.2 * scale, 'F');

  if (drawText) {
    // Text
    doc.setTextColor(blue[0], blue[1], blue[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14 * scale);
    doc.text('COUMBA FONDE', x + (15 * scale), y + (16.5 * scale));
    doc.setFontSize(8 * scale);
    doc.text('IMMO', x + (33.5 * scale), y + (22.5 * scale));
  }
};

const safeToLocaleString = (val: any) => {
  if (val === undefined || val === null || val === '') return '';
  const num = Number(val);
  if (isNaN(num)) return String(val);
  // Use dots as thousand separators
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

export const generateReceiptPDF = (receipt: any, contract?: any, paymentMethod?: any) => {
  try {
    // A5 format: 148 x 210 mm (Portrait)
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5'
    });
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    
    // Draw Outer Border
    doc.setDrawColor(0);
    doc.setLineWidth(0.3);
    doc.rect(margin, margin, pageWidth - (margin * 2), pageHeight - (margin * 2));
    
    // --- MAIN CONTENT AREA ---
    const mainX = margin + 10;
    const mainContentWidth = pageWidth - (margin * 2) - 10;
    let currentY = margin + 5;
    
    // Logo and Agency Info (Centered)
    const logoScale = 0.35;
    const logoWidth = 60 * logoScale;
    drawLogo(doc, (pageWidth - logoWidth) / 2, currentY, logoScale);
    
    currentY += 10;
    doc.setFontSize(11.5);
    doc.setFont('times', 'bold');
    doc.setTextColor(0, 33, 94);
    doc.text('COUMBA FONDE IMMO', pageWidth / 2, currentY, { align: 'center' });

    currentY += 4.2;
    doc.setFontSize(8.5);
    doc.setFont('times', 'bold');
    doc.setTextColor(20, 20, 20);
    doc.text('RC : SN-DKR.2014-A-193003   •   NINEA : 005265071', pageWidth / 2, currentY, { align: 'center' });

    currentY += 3.8;
    doc.setFontSize(8);
    doc.setFont('times', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text('Tél : +221 551 96 83   -   Cité Bata, Rufisque (Dakar)', pageWidth / 2, currentY, { align: 'center' });
    doc.setTextColor(0);

    // Total Amount (Clearly separated)
    const totalAmount = (receipt.amount || 0) + (receipt.prestations || 0) + (receipt.timbre || 0) + (receipt.caution || 0);
    currentY += 11;
    doc.setFontSize(12.5);
    doc.setFont('times', 'bold');
    doc.setTextColor(0, 33, 94);
    doc.text(`MONTANT : ${safeToLocaleString(totalAmount)} FCFA`, pageWidth - margin - 10, currentY, { align: 'right' });
    doc.setTextColor(0);
    
    currentY += 10;
    
    // Title
    doc.setFontSize(15);
    doc.setFont('times', 'bold');
    doc.setTextColor(0, 33, 94);
    if (receipt.customTitle) {
      doc.text(receipt.customTitle, pageWidth / 2, currentY, { align: 'center' });
    } else if ((receipt.caution || 0) > 0 && (receipt.amount || 0) === 0) {
      doc.text('REÇU DE CAUTION', pageWidth / 2, currentY, { align: 'center' });
    } else if ((receipt.caution || 0) > 0 && (receipt.amount || 0) > 0) {
      doc.text('QUITTANCE DE LOYER ET CAUTION', pageWidth / 2, currentY, { align: 'center' });
    } else {
      doc.text('QUITTANCE DE LOYER', pageWidth / 2, currentY, { align: 'center' });
    }
    doc.setTextColor(0);
    
    currentY += 13;
    doc.setFontSize(11);
    doc.setFont('times', 'normal');
    const lineSpacing = 11;

    // Bold fields options
    const isClientNameBold = receipt.boldClientName !== false;
    const isAmountWordsBold = !!receipt.boldAmountInWords;
    const isOccupyBold = !!receipt.boldOccupyText;
    const isPeriodLabelBold = receipt.boldPeriodLabel !== false;
    const isAddressBold = receipt.boldPropertyAddress !== false;
    const isPeriodDatesBold = !!receipt.boldPeriodDates;
    const isFaitABold = !!receipt.boldFaitA;

    // Reçu de M.
    doc.text(`Reçu de M.`, mainX, currentY);
    doc.setFont('times', isClientNameBold ? 'bold' : 'normal');
    doc.text(receipt.clientName || '................................................', mainX + 25, currentY);
    
    currentY += lineSpacing;
    
    // La somme de
    doc.setFont('times', 'normal');
    doc.text(`la somme de`, mainX, currentY);
    doc.setFont('times', isAmountWordsBold ? 'bold' : 'italic');
    const amountWords = receipt.amountInWords || numberToWordsFrench(totalAmount);
    const splitWords = doc.splitTextToSize(amountWords, mainContentWidth - 30);
    doc.text(splitWords, mainX + 30, currentY);
    
    const wordsLines = splitWords.length;
    currentY += (wordsLines * 6);
    doc.setFont('times', 'normal');
    
    let occupyText = `de loyer des locaux qu'il occupe`;
    const label = receipt.cautionLabel || 'caution';
    if ((receipt.caution || 0) > 0 && (receipt.amount || 0) === 0) {
      occupyText = `à titre de ${label} pour les locaux qu'il va occuper`;
    } else if ((receipt.caution || 0) > 0 && (receipt.amount || 0) > 0) {
      occupyText = `de loyer et de ${label} des locaux qu'il occupe`;
    }
    doc.setFont('times', isOccupyBold ? 'bold' : 'normal');
    doc.text(occupyText, mainX, currentY);
    
    currentY += lineSpacing;
    
    // Période
    doc.setFont('times', 'normal');
    doc.text(`pour la période de :`, mainX, currentY);
    doc.setFont('times', isPeriodLabelBold ? 'bold' : 'normal');
    doc.text(receipt.periodLabel || 'un mois', mainX + 35, currentY);
    
    currentY += lineSpacing;
    
    // Locaux
    const address = receipt.propertyAddress || contract?.propertyAddress || '................................................';
    doc.setFont('times', 'normal');
    doc.text(`dans la maison située à :`, mainX, currentY);
    currentY += 7;
    doc.setFont('times', isAddressBold ? 'bold' : 'normal');
    doc.text(address, mainX, currentY);
    
    currentY += lineSpacing;
    
    const parseReceiptDate = (dateVal: any): Date | null => {
      if (!dateVal) return null;
      const str = String(dateVal).trim();
      const d = /^\d{4}-\d{2}-\d{2}$/.test(str) ? new Date(`${str}T12:00:00`) : new Date(str);
      return isNaN(d.getTime()) ? null : d;
    };

    // Period
    const parsedStart = parseReceiptDate(receipt.periodStart);
    const parsedEnd = parseReceiptDate(receipt.periodEnd);
    const pStart = parsedStart ? parsedStart.toLocaleDateString('fr-FR') : '.......';
    const pEnd = parsedEnd ? parsedEnd.toLocaleDateString('fr-FR') : '.......';
    doc.setFont('times', isPeriodDatesBold ? 'bold' : 'normal');
    doc.text(`le dit commençant le ${pStart}`, mainX, currentY);
    currentY += 7;
    doc.text(`et finissant le ${pEnd}`, mainX, currentY);
    
    currentY += 15;
    
    // Bottom section
    doc.setFont('times', 'bold');
    doc.text('DONT QUITTANCE', pageWidth / 2, currentY, { align: 'center' });
    
    // Cachet PAYÉ stamped near DONT QUITTANCE / Date
    const parsedReceiptDate = (!receipt.leaveDateDotted && receipt.date) ? parseReceiptDate(receipt.date) : null;
    const formattedDate = parsedReceiptDate ? parsedReceiptDate.toLocaleDateString('fr-FR') : '...... / ...... / 20......';
    const hasExplicitDate = !!parsedReceiptDate;
    if (receipt.includePaidStamp !== false) {
      const paidStampX = pageWidth - margin - 48;
      const paidStampY = currentY - 14;
      drawPaidStampOnPDF(doc, paidStampX, paidStampY, 44, 20, {
        agencyName: 'COUMBA FONDE IMMO',
        rccm: 'RC : SN-DKR.2014-A-193003',
        ninea: 'NINEA : 005265071',
        phone: '+221 551 96 83',
        date: hasExplicitDate ? formattedDate : ''
      });
    }

    currentY += 12;
 
    // Reset font for the date line first
    doc.setFontSize(12);
    doc.setFont('times', isFaitABold ? 'bold' : 'normal');
    doc.text(`Fait à Rufisque, le ${formattedDate}`, pageWidth - margin - 10, currentY, { align: 'right' });

    currentY += 8; // Add space between date and NOTA

    // Add NOTA text on the left in smaller font
    doc.setFontSize(6.5);
    doc.setFont('times', 'italic');
    const notaText = "NOTA : un locataire peut déménager :\n" +
      "1. Qu'il n'ait justifié au propriétaire par une quittance du percepteur qu'il a acquitté toutes ses conditions personnelles et immobilières de l'année courante.\n" +
      "2. Qu'il n'ait donné ou reçu congé par écrit dans les délais prescrits.\n" +
      "3. Qu'il n'ait fait faire toutes les réparations locatives à sa charge suivant l'usage ou d'après l'état des lieux s'il en existe un, il ne pourra sous louer en tout ou en partie les locaux cédés sans le consentement du propriétaire.";
    const splitNota = doc.splitTextToSize(notaText, 75);
    doc.text(splitNota, mainX, currentY);

    // Official Stamp & Signature on the right side
    if (receipt.includeStamp !== false) {
      const stampBoxX = pageWidth - margin - 42;
      const stampBoxY = currentY - 2;
      
      doc.setFontSize(8.5);
      doc.setFont('times', 'bold');
      doc.setTextColor(0, 33, 94);
      doc.text("L'AGENCE / LA GÉRANTE", pageWidth - margin - 22, stampBoxY, { align: 'center' });

      // Draw official circular stamp
      drawOfficialStampOnPDF(doc, stampBoxX, stampBoxY + 2, 40, 40, {
        agencyName: 'COUMBA FONDE IMMO',
        rccm: 'RC : SN-DKR.2014-A-193003',
        ninea: 'NINEA : 005265071',
        phone: '+221 551 96 83',
        managerTitle: receipt.managerTitle || 'LA GÉRANTE',
        date: hasExplicitDate ? formattedDate : undefined
      });
      doc.setTextColor(0);
    }
    
    // Bottom legal line
    doc.setFontSize(6.5);
    doc.setFont('times', 'bold');
    doc.setTextColor(40, 40, 40);
    doc.text('COUMBA FONDE IMMO — RC : SN-DKR.2014-A-193003 — NINEA : 005265071 — Tél : +221 551 96 83', pageWidth / 2, pageHeight - margin - 1.5, { align: 'center' });
    doc.setTextColor(0);
    
    doc.save(`Quittance_${receipt.clientName || 'Client'}_${receipt.date || 'Date'}.pdf`);
  } catch (error) {
    console.error('Error generating receipt PDF:', error);
    alert('Erreur lors de la génération de la quittance PDF.');
  }
};

export const generateContractPDF = (contract: any) => {
  try {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    let y = 15;

    // Header - Agency Logo
    const logoScale = 0.5;
    const logoWidth = 60 * logoScale;
    drawLogo(doc, (pageWidth - logoWidth) / 2, y, logoScale);
    y += 18;
    doc.setFontSize(13);
    doc.setFont('times', 'bold');
    doc.setTextColor(0, 33, 94);
    doc.text('COUMBA FONDE IMMO', pageWidth / 2, y, { align: 'center' });
    y += 5;
    doc.setFontSize(9);
    doc.setFont('times', 'bold');
    doc.setTextColor(20, 20, 20);
    doc.text('RC : SN-DKR.2014-A-193003   •   NINEA : 005265071', pageWidth / 2, y, { align: 'center' });
    y += 4.5;
    doc.setFontSize(8.5);
    doc.setFont('times', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text('Tél : +221 551 96 83   -   Cité Bata, Rufisque (Dakar)', pageWidth / 2, y, { align: 'center' });
    y += 10;

    // Contract Title Box
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.5);
    doc.rect(margin, y, contentWidth, 12);
    doc.setFontSize(16);
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.text(`CONTRAT DE ${contract.type?.toUpperCase() || 'LOCATION'}`, pageWidth / 2, y + 8, { align: 'center' });
    y += 25;

    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');

    const addText = (text: string, isBold: boolean = false, spacing: number = 8) => {
      if (y > 270) {
        addFooter(doc, contract.villaNumber);
        doc.addPage();
        y = 25;
      }
      doc.setFont('helvetica', isBold ? 'bold' : 'normal');
      doc.setFontSize(14);
      const splitText = doc.splitTextToSize(text, contentWidth);
      
      // Use justified alignment for longer paragraphs
      if (splitText.length > 1 && !isBold) {
        doc.text(splitText, margin, y, { align: 'justify', maxWidth: contentWidth });
      } else {
        doc.text(splitText, margin, y);
      }
      
      y += (splitText.length * spacing);
    };

    const addSectionTitle = (title: string) => {
      y += 6;
      doc.setDrawColor(200);
      doc.setLineWidth(0.1);
      doc.line(margin, y + 1, margin + 40, y + 1);
      y += 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(30, 58, 138);
      doc.text(title, margin, y);
      y += 8;
      doc.setTextColor(0);
      doc.setFontSize(14);
    };

    // Parties
    addSectionTitle('ENTRE LES SOUSSIGNÉS :');
    addText(`D'une part : ${contract.bailleurName || '(Prénom et nom du Bailleur)'}`, true);
    addText(`Représenté par Madame Mariama BA, la gérante de CFI (COUMBA FODE IMMO) CIN N° 2 286 1992 06207, demeurant à la cité Gabon Rufisque, Villa N° 137.`);
    y += 4;
    addText(`D'autre part :`, true);
    addText(`Le Preneur : ${contract.clientName || '................................'}`, true);
    addText(`CNI N° : ${contract.clientCNI || '................................'}`);
    addText(`TEL : ${contract.clientPhone || '................................'}`);
    y += 8;

    // Objet
    addSectionTitle('OBJET ET DURÉE :');
    addText(`Le preneur s'engage à prendre en location les locaux à usage D'HABITATION dont la désignation est : ${contract.propertyDesignation || '................................'} sise à ${contract.propertyAddress || 'la cité BATA'}.`);
    if (contract.nbNote) addText(`NB : ${contract.nbNote}`, true);
    y += 4;

    addText(`Cette location qui prend effet à partir du ${contract.startDate || '................'} se termine en ${contract.endDate || '................'}.`);
    addText(`Le présent contrat à durée déterminée de ${contract.duration || '................'} est renouvelable par tacite reconduction.`);
    y += 4;

    // Price
    addSectionTitle('LOYER ET CONDITIONS DE PAIEMENT :');
    addText(`La location est consentie au prix de ${contract.priceInWords || '................'} (${safeToLocaleString(contract.price)} FCFA) par mois, payable par terme mensuel et d'avance au plus tard le 05 de chaque mois.`);
    addText(`Tout mois commencé est dû dans son intégralité par le locataire.`);
    addText(`Le loyer est portable et non quérable dans les bureaux de l'agence immobilière :`);
    addText(`Sis à Cité BATA Rufisque en face AVISEN.`, true);
    addText(`TOUT locataire qui dépasse la date limite du paiement sera tenu de payer une amende de trois mille francs (3000 FCFA) représentant les frais de déplacement des agents.`);
    y += 4;

    // Etat des lieux
    addSectionTitle('ÉTAT DES LIEUX :');
    addText(`Le preneur reconnaît par la présente prendre les lieux loués en bon état de réparations locatives et s'engage en conséquence à les rendre, au moment de son départ, en parfait état d'entretien, conformément à l'état des lieux dressé contradictoirement entre les parties.`);
    y += 4;

    // Engagements
    addSectionTitle('ENGAGEMENTS DU PRENEUR :');
    addText(`Il s'engage formellement à acquitter exactement, pendant toute la durée de son occupation, les factures d'eau, d'électricité, les ordures ménagères et la vidange des fosses septiques de manière à ce qu'aucun recours ne puisse être exercé à cet égard contre l'agence immobilière ou le propriétaire.`);
    addText(`Il s'engage à satisfaire toutes les charges de voirie, de police et d'hygiène qui lui incombent afin qu'aucun recours ne puisse être exercé à cet égard contre l'agence immobilière ou le propriétaire.`);
    addText(`L'enregistrement du présent bail est à la charge du locataire.`);
    y += 4;

    // Caution
    addSectionTitle('CAUTION :');
    addText(`Le preneur verse à titre de caution une avance de 300 000 FRANCS CFA (TROIS CENT MILLE FRANCS CFA) équivalent à deux mois de loyer.`);
    addText(`Cette somme, non productive d'intérêts, ne sera remboursée qu'après :`);
    const cautionPoints = [
      "Avoir restitué les lieux loués en parfait état locatif (notamment la révision de l'installation de plomberie, de l'électricité, la réfection des peintures et dans tous les cas la remise des clefs).",
      "Avoir obtenu de la Sen'Eau un quitus attestant le paiement des factures pendant la période d'occupation et jusqu'au jour du constat de départ.",
      "Avoir rapporté la preuve de la résiliation de son contrat d'électricité.",
      "Avoir payé son loyer jusqu'à la date échue du préavis ou du mois de la remise des clefs si celle-ci est postérieure au préavis.",
      "Avoir repris la peinture (l'appartement que vous venez de louer a été entièrement repeint)."
    ];
    cautionPoints.forEach(p => addText(`- ${p}`, false, 5));
    addText(`À défaut, il sera prélevé sur ladite caution les sommes correspondantes aux frais de remise en état des lieux ainsi que le montant des factures d'eau, d'électricité et de téléphone non réglées.`);
    addText(`Il demeure bien entendu que ces formalités de remise en état et la réalisation des travaux devront être effectuées pendant la période du préavis.`);
    y += 4;

    addText(`L'attention du ou des preneurs a été particulièrement attirée sur la teneur des articles ci-dessous cités :`, true);
    y += 4;

    // Articles
    const articles = [
      { t: 'ARTICLE 1 :', c: 'Le prix du loyer du présent contrat de location a été revu à la baisse en référence à la nouvelle loi relative à la réduction du prix du loyer.' },
      { t: 'ARTICLE 2 :', c: 'Le preneur est tenu à quatre (04) obligations principales :\n- D\'user de la chose louée en bon locataire suivant la destination qui lui a été donnée par le bail ou suivant celle présumée d\'après les circonstances à défaut de convention.\n- De payer le loyer aux termes convenus.\n- De veiller à ne pas troubler la jouissance paisible des voisins par le bruit, la fumée ou tout autre agissement de son fait ou du fait de tous occupants de son chef.\n- La participation au nettoyage des parties communes.' },
      { t: 'ARTICLE 3 :', c: 'S\'il n\'a pas été fait d\'état des lieux, le preneur est présumé les avoir reçus en bon état de réparations locatives et devra les rendre tels qu\'il les a trouvés au moment de la prise des clés, sauf preuve du contraire.' },
      { t: 'ARTICLE 4 :', c: 'Le preneur répond de l\'incendie à moins qu\'il ne prouve que l\'incendie soit arrivé par cas fortuit ou force majeure ou par vice de construction.' },
      { t: 'ARTICLE 5 :', c: 'Le preneur répond des dégradations qui surviennent pendant sa jouissance des lieux à moins qu\'il ne prouve qu\'elles ne sont pas de son fait. En conséquence des articles ci-dessus, le preneur accepte que toutes les détériorations, quelles qu\'elles soient, et notamment les carreaux cassés, les clefs perdues, les murs tachés, les grillages moustiquaires cassés ou déchirés, etc., soient à sa charge. Un état des lieux sera dressé avant son départ. Il devra verser une provision suffisante pour couvrir les réparations qui seront jugées nécessaires et qui lui seront imputables.\nIl est rappelé que les frais de débouchage de toutes les canalisations, notamment celles du tout-à-l\'égout, sont toujours à la charge du locataire.\nPour garantir le recours du propriétaire en cas d\'incendie, le preneur s\'engage à assurer ses risques locatifs ainsi que les objets garnissant les lieux loués auprès d\'une Compagnie d\'Assurance notoirement solvable au moment de son entrée en jouissance.\nLe preneur s\'interdit de sous-louer ou de céder son droit au présent contrat sans en référer au propriétaire ou à son représentant suivant les dispositions de la loi n° 66-70 du 13 juillet 1966.' },
      { t: 'ARTICLE 6 :', c: 'Chacune des deux parties a la faculté de dénoncer le présent engagement à tout moment par lettre recommandée six (6) mois à l\'avance pour le bailleur ou par exploit d\'huissier, et deux (2) mois pour le preneur.\nLorsque le preneur aura reçu ou donné congé, le bailleur pourra faire mettre un écriteau à l\'emplacement de son choix indiquant que les lieux sont à louer. Le preneur devra laisser visiter les lieux les jours ouvrables sans rendez-vous au moins 3 fois par semaine. Il en serait de même en cas de mise en vente des locaux.' },
      { t: 'ARTICLE 7 :', c: 'Le bailleur aura la faculté de faire expulser le locataire avec l\'appui d\'un huissier de justice en cas de non-respect des clauses du contrat.\nLe bailleur peut rompre le présent contrat à tout moment si le locataire ne respecte pas ses obligations : troubles de voisinage, travaux de transformation effectués sans autorisation, défaut d\'entretien du logement.' }
    ];

    articles.forEach(art => {
      addText(art.t, true, 5);
      addText(art.c, false, 5);
      y += 2;
    });

    // Clause Resolutoire
    addSectionTitle('CLAUSE RÉSOLUTOIRE :');
    addText(`À défaut de paiement à son échéance d'un seul terme de loyer ou d'inexécution de l'une des conditions qui précèdent, le présent contrat sera résilié de plein droit trente jours après un simple commandement de paiement ou de mise en demeure resté sans effet, sans qu'il soit besoin de remplir d'autres formalités judiciaires. Une simple ordonnance de référé autorisant l'expulsion, et nonobstant toutes offres ou consignations ultérieures, attribution de juridiction est donnée au président du tribunal statuant en référé pour ordonner dans ce cas l'expulsion du locataire.`);
    addText(`Le locataire s'engage à payer sa consommation d'eau après un partage proportionnel de la consommation totale. Tout locataire qui occasionne une coupure en ne payant pas à temps sa part de facture sera tenu de payer les frais de rétablissement. En cas de procédure, les frais de celle-ci et les honoraires de l'avocat sont à la charge du locataire.`);
    y += 15;

    // Signatures
    if (y > 225) {
      addFooter(doc, contract.villaNumber);
      doc.addPage();
      y = 30;
    }

    doc.setFont('helvetica', 'bold');
    doc.text('LA GÉRANTE', margin + 20, y);
    doc.text('LE PRENEUR', pageWidth - margin - 50, y);
    
    // Draw official circular stamp under LA GÉRANTE
    const contractDate = contract.date ? new Date(contract.date).toLocaleDateString('fr-FR') : new Date().toLocaleDateString('fr-FR');
    drawOfficialStampOnPDF(doc, margin + 8, y + 4, 38, 38, {
      agencyName: 'COUMBA FONDE IMMO',
      rccm: 'RC : SN-DKR.2014-A-193003',
      ninea: 'NINEA : 005265071',
      phone: '+221 551 96 83',
      managerTitle: 'LA GÉRANTE',
      date: contractDate
    });

    y += 38;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.text(`Fait à RUFISQUE, le ${contractDate}`, pageWidth - margin, y, { align: 'right' });

    addFooter(doc, contract.villaNumber);
    
    doc.save(`Contrat_${contract.clientName || 'Client'}_${contract.type || 'Type'}.pdf`);
  } catch (error) {
    console.error('Error generating contract PDF:', error);
    alert('Erreur lors de la génération du contrat PDF.');
  }
};

export const generateMonthlyReportPDF = (report: any) => {
  try {
    const doc = new jsPDF();
    
    // Header with Logo
    const isOnePage = !!report.forceOnePage;
    const reportCurrency = report.reportCurrency !== undefined ? report.reportCurrency : ' FCFA';
    
    // Header
    const logoScale = isOnePage ? 0.38 : 0.45;
    const logoWidth = 60 * logoScale;
    drawLogo(doc, (210 - logoWidth) / 2, isOnePage ? 7 : 8, logoScale);
    
    // Agency Legal Header
    doc.setFontSize(isOnePage ? 11 : 13);
    doc.setFont('times', 'bold');
    doc.setTextColor(0, 33, 94);
    doc.text('COUMBA FONDE IMMO', 105, isOnePage ? 23 : 26, { align: 'center' });

    doc.setFontSize(isOnePage ? 8.5 : 9.5);
    doc.setFont('times', 'bold');
    doc.setTextColor(20, 20, 20);
    doc.text('RC : SN-DKR.2014-A-193003   •   NINEA : 005265071', 105, isOnePage ? 27.5 : 31, { align: 'center' });

    doc.setFontSize(isOnePage ? 8 : 8.5);
    doc.setFont('times', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text('Tél : +221 551 96 83   -   Cité Bata, Rufisque (Dakar)', 105, isOnePage ? 31.5 : 35.5, { align: 'center' });
    doc.setTextColor(0);
    
    doc.setFontSize(isOnePage ? 11 : 13);
    doc.setFont('helvetica', 'bold');
    doc.text('Chez : ', 20, isOnePage ? 39 : 44);
    doc.setFont('times', 'bold');
    doc.text(report.chez || '...', 36, isOnePage ? 39 : 44);
    
    doc.setFont('helvetica', 'bold');
    doc.text('Mois : ', 130, isOnePage ? 39 : 44);
    doc.setFont('times', 'bold');
    doc.text(report.mois || '...', 146, isOnePage ? 39 : 44);
    
    doc.setFontSize(isOnePage ? 13 : 15);
    doc.setTextColor(0, 33, 94);
    if (report.title) {
      doc.setFont('times', 'bold');
      doc.text(report.title, 105, isOnePage ? 48 : 54, { align: 'center' });
    } else {
      doc.setFont('helvetica', 'bold');
      doc.text('BILAN MENSUEL', 105, isOnePage ? 48 : 54, { align: 'center' });
    }
    doc.setTextColor(0);
    
    // Table
    const columns = report.columns || [
      { id: 'prenoms', label: 'Prénoms', type: 'text' },
      { id: 'nom', label: 'Nom', type: 'text' },
      { id: 'loyer', label: 'Loyer', type: 'number' },
      { id: 'paye', label: 'Payé', type: 'number' },
      { id: 'nonPaye', label: 'Non Payé', type: 'number' },
    ];

    const tableHead = [columns.map((col: any) => col.label)];
    
    const totalPaye = report.totalPaye !== undefined ? report.totalPaye : (report.items || []).reduce((sum: number, item: any) => sum + (Number(item.paye) || 0), 0);
    const colSpan = Math.max(1, columns.length - 2);
    const isBlankOrZero = (v: any) => v === undefined || v === null || v === '' || Number(v) === 0;
    const isBlankReportTotals = isBlankOrZero(totalPaye) && isBlankOrZero(report.totalCommission) && isBlankOrZero(report.totalRemettre);

    // Create a 2D array to track which cells are already covered by spans
    const covered = (report.items || []).map(() => columns.map(() => false));
    const tableBody: any[] = [];

    (report.items || []).forEach((item: any, rowIdx: number) => {
      const row: any[] = [];
      columns.forEach((col: any, colIdx: number) => {
        if (covered[rowIdx][colIdx]) return; // Skip if covered by a previous span

        const span = item[`_span_${col.id}`] || { rowSpan: 1, colSpan: 1 };
        const val = item[col.id];
        const suffix = col.suffix !== undefined ? col.suffix : (col.type === 'number' ? ' FCFA' : '');
        const hideCellZero = isBlankReportTotals && col.type === 'number' && isBlankOrZero(val);
        const formatted = hideCellZero ? '' : safeToLocaleString(val);
        const content = formatted === '' ? '' : `${formatted}${suffix}`;

        // Mark covered cells
        for (let r = 0; r < span.rowSpan; r++) {
          for (let c = 0; c < span.colSpan; c++) {
            if (rowIdx + r < covered.length && colIdx + c < covered[0].length) {
              covered[rowIdx + r][colIdx + c] = true;
            }
          }
        }

        row.push({
          content: content,
          rowSpan: span.rowSpan,
          colSpan: span.colSpan,
          styles: {
            halign: report.centerText ? 'center' : (col.type === 'number' ? 'right' : 'left'),
            font: 'times',
            textColor: [0, 0, 0]
          }
        });
      });
      if (row.length > 0) {
        tableBody.push(row);
      }
    });
    
    if (!report.hideTotalPaye) {
      const totalPayeContent = isBlankOrZero(totalPaye)
        ? ''
        : `${safeToLocaleString(totalPaye)}${reportCurrency}`;
      tableBody.push([
        { content: 'TOTAL', colSpan: colSpan, styles: { halign: 'right', fontStyle: 'bold' } },
        { content: totalPayeContent, colSpan: columns.length - colSpan, styles: { fontStyle: 'bold' } }
      ]);
    }

    if (!report.hideCommission) {
      const commissionContent = report.commissionInWords 
        ? report.commissionWords || '' 
        : (isBlankOrZero(report.totalCommission) ? '' : `${safeToLocaleString(report.totalCommission)}${reportCurrency}`);
        
      tableBody.push([
        { content: 'Commission', colSpan: colSpan, styles: { halign: 'right', fontStyle: 'bold' } },
        { content: commissionContent, colSpan: columns.length - colSpan, styles: { fontStyle: 'bold' } }
      ]);
    }

    // Add custom rows if any
    if (report.customRows && Array.isArray(report.customRows) && report.customRows.length > 0) {
      report.customRows.forEach((row: any) => {
        if (row && row.label) {
          const suffix = row.suffix !== undefined ? row.suffix : ' FCFA';
          const customContent = isBlankOrZero(row.value) ? '' : `${safeToLocaleString(row.value)}${suffix}`;
          tableBody.push([
            { content: row.label, colSpan: colSpan, styles: { halign: 'right', fontStyle: 'bold' } },
            { content: customContent, colSpan: columns.length - colSpan, styles: { fontStyle: 'bold' } }
          ]);
        }
      });
    }

    if (!report.hideTotalRemettre) {
      const totalRemettreContent = isBlankOrZero(report.totalRemettre)
        ? ''
        : `${safeToLocaleString(report.totalRemettre)}${reportCurrency}`;
      tableBody.push([
        { content: 'Total à remettre', colSpan: colSpan, styles: { halign: 'right', fontStyle: 'bold' } },
        { content: totalRemettreContent, colSpan: columns.length - colSpan, styles: { fontStyle: 'bold' } }
      ]);
    }

    const tableFontSize = 
      report.tableFontSize === 'small' ? 8 : 
      report.tableFontSize === 'large' ? 12 : 10;

    autoTable(doc, {
      startY: isOnePage ? 53 : 60,
      head: tableHead,
      body: tableBody,
      theme: 'grid',
      headStyles: { 
        fillColor: [30, 58, 138], 
        halign: report.centerText ? 'center' : 'center', // Keep head centered usually, or follow centerText
        font: 'helvetica',
        fontStyle: 'bold',
        lineWidth: 0.5,
        lineColor: [0, 0, 0],
        textColor: [255, 255, 255]
      },
      styles: { 
        fontSize: tableFontSize, 
        cellPadding: report.tableFontSize === 'small' ? 2 : (report.tableFontSize === 'large' ? 5 : 3),
        lineWidth: 0.5,
        lineColor: [0, 0, 0],
        font: 'helvetica',
        textColor: [0, 0, 0]
      },
      columnStyles: columns.reduce((acc: any, col: any, idx: number) => {
        acc[idx] = { halign: report.centerText ? 'center' : (col.type === 'number' ? 'right' : 'left') };
        return acc;
      }, {})
    });
    
    const finalY = (doc as any).lastAutoTable.finalY;
    const pageHeight = doc.internal.pageSize.getHeight();
    const pageWidth = doc.internal.pageSize.getWidth();
    let currentY = 0;
    
    // Check if we need a new page for the final section (Arreté + Date + Signatures + Stamp)
    // We need about 65mm of space for a comfortable layout with stamp, less if one page forced
    const requiredSpace = isOnePage ? (report.hideSignatures ? 30 : 45) : (report.hideSignatures ? 45 : 68);
    
    if (!isOnePage && finalY + requiredSpace > pageHeight - 20) {
      addFooter(doc, report.villaNumber);
      doc.addPage();
      currentY = 20; 
    } else {
      currentY = finalY + (isOnePage ? 8 : 15);
    }
    
    // 1. ARRETE A LA SOMME DE (Centered)
    if (!report.hideArrete) {
      doc.setFontSize(isOnePage ? 8 : 10);
      const label = "ARRETE A LA SOMME DE : ";
      const rawArrete = (report.arreteSomme || '').trim();
      const isAutoZeroArrete = isBlankOrZero(report.totalRemettre) && /^z[eé]ro\s+/i.test(rawArrete);
      const value = (!rawArrete || isAutoZeroArrete)
        ? '........................................................................'
        : report.arreteSomme;
      
      doc.setFont('helvetica', 'bold');
      const labelWidth = doc.getTextWidth(label);
      doc.setFont('times', 'bold');
      const valueWidth = doc.getTextWidth(value);
      
      const startX = Math.max(15, (pageWidth - (labelWidth + valueWidth)) / 2);
      
      doc.setFont('helvetica', 'bold');
      doc.text(label, startX, currentY);
      doc.setFont('times', 'bold');
      doc.text(value, startX + labelWidth, currentY);
      
      currentY += (isOnePage ? 4 : 6) + (isOnePage ? 3 : 8);
    }
    
    // 2. Fait à Rufisque (Date avec mois en lettres)
    doc.setFontSize(isOnePage ? 7.5 : 9.5);
    const parseReportDate = (dateVal: any): Date | null => {
      if (!dateVal) return null;
      const str = String(dateVal).trim();
      const d = /^\d{4}-\d{2}-\d{2}$/.test(str) ? new Date(`${str}T12:00:00`) : new Date(str);
      return isNaN(d.getTime()) ? null : d;
    };
    const parsedReportDate = parseReportDate(report.date);
    const formattedReportDate = parsedReportDate
      ? parsedReportDate.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
      : '...';
    const formattedStampDate = parsedReportDate
      ? parsedReportDate.toLocaleDateString('fr-FR')
      : undefined;
    
    doc.setFont('times', 'normal');
    doc.text(formattedReportDate, pageWidth - 20, currentY, { align: 'right' });
    const dateWidth = doc.getTextWidth(formattedReportDate);
    
    doc.setFont('helvetica', 'normal');
    doc.text('Fait à Rufisque, le ', pageWidth - 20 - dateWidth, currentY, { align: 'right' });
    
    currentY += isOnePage ? 10 : 15;
    
    // 3. Signatures & Cachet Officiel
    if (!report.hideSignatures) {
      doc.setFont('helvetica', 'bold');
      const managerLabel = report.managerTitle || 'La Gérante';
      const bailleurLabel = report.bailleurLabel || 'Le BAILLEUR';

      doc.text(managerLabel, 40, currentY);
      doc.text(bailleurLabel, 140, currentY);

      // Cachet officiel COUMBA FONDE IMMO en dessous de La Gérante
      if (report.includeStamp !== false) {
        const stampSize = isOnePage ? 30 : 38;
        const stampX = 24; // Centered under/around La Gérante (x=40)
        const stampY = currentY + (isOnePage ? 2 : 4);
        drawOfficialStampOnPDF(doc, stampX, stampY, stampSize, stampSize, {
          agencyName: 'COUMBA FONDE IMMO',
          rccm: 'RC : SN-DKR.2014-A-193003',
          ninea: 'NINEA : 005265071',
          phone: '+221 551 96 83',
          managerTitle: report.managerTitle || 'LA GÉRANTE',
          date: formattedStampDate
        });
      }

      // Cachet PAYÉ placé en dessous de Le BAILLEUR pour tous les bilans
      if (report.includePaidStamp !== false) {
        const paidSizeW = isOnePage ? 38 : 46;
        const paidSizeH = isOnePage ? 18 : 22;
        const bailleurTextWidth = doc.getTextWidth(bailleurLabel);
        const bailleurCenterX = 140 + bailleurTextWidth / 2;
        let paidX = bailleurCenterX - paidSizeW / 2;
        if (paidX + paidSizeW > pageWidth - 12) {
          paidX = pageWidth - 12 - paidSizeW;
        }
        const paidY = currentY + (isOnePage ? 3 : 5);
        drawPaidStampOnPDF(doc, paidX, paidY, paidSizeW, paidSizeH, {
          agencyName: 'COUMBA FONDE IMMO',
          rccm: 'RC : SN-DKR.2014-A-193003',
          ninea: 'NINEA : 005265071',
          phone: '+221 551 96 83',
          date: formattedStampDate
        });
      }
    }
    
    if (!report.hideFooter) {
      addFooter(doc, report.villaNumber);
    }
    
    doc.save(`Bilan_${report.chez || 'Bailleur'}_${report.mois || 'Mois'}.pdf`);
  } catch (error) {
    console.error('Error generating monthly report PDF:', error);
    alert('Erreur lors de la génération du bilan PDF.');
  }
};

export const generateInvoicePDF = (invoice: any) => {
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth(); // 210
    const pageHeight = doc.internal.pageSize.getHeight(); // 297
    const margin = 15;

    // Outer Border (Very light and elegant)
    doc.setDrawColor(220, 225, 235);
    doc.setLineWidth(0.3);
    doc.rect(margin, margin, pageWidth - (margin * 2), pageHeight - (margin * 2));

    // 1. Centered Header (Big Logo & Centered Agency Name)
    const logoScale = 1.2;
    const iconWidth = 33 * logoScale; 
    const logoX = (pageWidth - iconWidth) / 2;
    const logoY = margin + 8;
    
    // Draw centered logo icon (without the side text)
    drawLogo(doc, logoX, logoY, logoScale, false);

    // Write a BIG, BEAUTIFUL, CENTERED "COUMBA FONDE IMMO" heading below the icon
    let agencyY = logoY + (19 * logoScale) + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22); // Majestic and very large!
    doc.setTextColor(0, 33, 94); // Deep brand blue
    doc.text('COUMBA FONDE IMMO', pageWidth / 2, agencyY, { align: 'center' });

    // Center additional agency contact details below the logo with larger font sizes
    agencyY += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10); // Clear and highly legible
    doc.setTextColor(71, 85, 105);
    doc.text('Cité Gabon Villa N° 380 - Rufisque, Sénégal', pageWidth / 2, agencyY, { align: 'center' });
    
    agencyY += 5.5;
    doc.text('Tél : +221 77 551 96 83   |   Email : coumbafonde@gmail.com', pageWidth / 2, agencyY, { align: 'center' });
    
    agencyY += 5.5;
    doc.setFont('helvetica', 'bold');
    doc.text('NINEA : 005265071  /  RCCM : SN-DKR.2014-19303', pageWidth / 2, agencyY, { align: 'center' });
    agencyY += 7;

    // Elegant deep blue divider line
    doc.setDrawColor(0, 33, 94);
    doc.setLineWidth(0.6);
    doc.line(margin + 5, agencyY, pageWidth - margin - 5, agencyY);

    // 2. Invoice Meta Details & Client Info
    let currentY = agencyY + 13;

    // Left Column: Invoice Meta
    doc.setTextColor(0, 33, 94);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16); // Highly readable invoice number
    doc.text(`FACTURE N° : ${invoice.invoiceNumber}`, margin + 5, currentY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42); // Clear high-contrast slate-900
    currentY += 8;
    
    doc.text(`Date d'émission : `, margin + 5, currentY);
    doc.setFont('helvetica', 'normal');
    doc.text(`${invoice.date ? new Date(invoice.date).toLocaleDateString('fr-FR') : ''}`, margin + 5 + doc.getTextWidth(`Date d'émission : `), currentY);
    
    if (invoice.dueDate) {
      currentY += 6.5;
      doc.setFont('helvetica', 'bold');
      doc.text(`Date d'échéance : `, margin + 5, currentY);
      doc.setFont('helvetica', 'normal');
      doc.text(`${new Date(invoice.dueDate).toLocaleDateString('fr-FR')}`, margin + 5 + doc.getTextWidth(`Date d'échéance : `), currentY);
    }
    
    if (invoice.status) {
      currentY += 6.5;
      doc.setFont('helvetica', 'bold');
      doc.text(`Statut : `, margin + 5, currentY);
      const labelW = doc.getTextWidth(`Statut : `);
      
      if (invoice.status === 'Payé') {
        doc.setTextColor(16, 124, 65); // Clear Green
      } else if (invoice.status === 'Envoyé') {
        doc.setTextColor(0, 90, 180); // Clear Blue
      } else {
        doc.setTextColor(220, 50, 50); // Red
      }
      doc.text(String(invoice.status).toUpperCase(), margin + 5 + labelW, currentY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
    }

    // Right Column: Client Box with rounded corners and soft background
    const clientBoxW = 90;
    const clientBoxH = 38;
    const clientBoxX = pageWidth - margin - 5 - clientBoxW;
    const clientBoxY = agencyY + 11;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(148, 163, 184); // more defined border
    doc.setLineWidth(0.4);
    doc.roundedRect(clientBoxX, clientBoxY, clientBoxW, clientBoxH, 2, 2, 'FD');

    doc.setTextColor(0, 33, 94);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('FACTURÉ À :', clientBoxX + 6, clientBoxY + 7);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13); // Large bold name
    doc.text(invoice.clientName || '...', clientBoxX + 6, clientBoxY + 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    let clientY = clientBoxY + 22;
    
    if (invoice.clientAddress) {
      doc.text(invoice.clientAddress, clientBoxX + 6, clientY);
      clientY += 5.5;
    }
    if (invoice.clientPhone) {
      doc.text(`Tél : ${invoice.clientPhone}`, clientBoxX + 6, clientY);
      clientY += 5.5;
    }
    if (invoice.clientEmail) {
      doc.text(`Email : ${invoice.clientEmail}`, clientBoxX + 6, clientY);
    }

    // 3. Invoice Items Table (More spaced, high-contrast, beautiful borders)
    currentY = Math.max(currentY + 15, clientBoxY + clientBoxH + 10);

    const tableHead = [['Quantité', 'Désignation', 'Prix Unitaire (FCFA)', 'Total (FCFA)']];
    const tableBody = (invoice.items || []).map((item: any) => [
      item.quantity || 1,
      item.description || item.designation || '...',
      safeToLocaleString(item.unitPrice),
      safeToLocaleString(item.totalPrice || ((item.quantity || 1) * (item.unitPrice || 0)))
    ]);

    autoTable(doc, {
      startY: currentY,
      head: tableHead,
      body: tableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [0, 33, 94], // Deep brand blue background
        halign: 'center',
        font: 'helvetica',
        fontStyle: 'bold',
        textColor: [255, 255, 255], // White text for strong contrast
        fontSize: 13, // Keep the clean, large, prominent font size
      },
      styles: {
        fontSize: 13, // Identical clean, large, prominent font size for table contents
        fontStyle: 'bold', // Perfectly bold as requested!
        cellPadding: 7, // Even more generous padding for high readability
        font: 'helvetica',
        textColor: [0, 33, 94], // Exact same deep blue color for maximum contrast and readability
        lineColor: [71, 85, 105], // Solid visible borders
        lineWidth: 0.4,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252] // alternate row background
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 26 },
        1: { halign: 'left' },
        2: { halign: 'right', cellWidth: 48 },
        3: { halign: 'right', cellWidth: 48 }
      }
    });

    let finalY = (doc as any).lastAutoTable.finalY + 8;

    // 4. Totals Block (Elegant bordered card on the right side)
    const totalsWidth = 90;
    const totalsX = pageWidth - margin - 5 - totalsWidth;
    const totalsHeight = (invoice.taxRate > 0) ? 32 : 22;

    doc.setFillColor(250, 251, 253);
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.4);
    doc.roundedRect(totalsX, finalY, totalsWidth, totalsHeight, 1.5, 1.5, 'FD');

    let textY = finalY + 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(51, 65, 85);

    // Subtotal
    doc.text('Sous-Total HT :', totalsX + 5, textY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`${safeToLocaleString(invoice.subTotal)} FCFA`, pageWidth - margin - 10, textY, { align: 'right' });

    // TVA if applicable
    if (invoice.taxRate > 0) {
      textY += 7.5;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      doc.text(`TVA (${invoice.taxRate}%) :`, totalsX + 5, textY);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`${safeToLocaleString(invoice.taxAmount)} FCFA`, pageWidth - margin - 10, textY, { align: 'right' });
    }

    // Total TTC
    textY += 8.5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 33, 94);
    doc.setFontSize(13); // Bold and distinct
    doc.text('Montant Total TTC :', totalsX + 5, textY);
    doc.text(`${safeToLocaleString(invoice.totalAmount)} FCFA`, pageWidth - margin - 10, textY, { align: 'right' });
    
    finalY += totalsHeight + 12;

    // 5. Amount in Words (Must be bold, formatted perfectly to fit page)
    const totalInWords = numberToWordsFrench(invoice.totalAmount);
    if (totalInWords) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5); // Very clear bold words
      doc.setTextColor(15, 23, 42); // Bold dark color
      
      const textToDraw = `Arrêtée la présente facture à la somme de : ${totalInWords.toUpperCase()} FRANCS CFA.`;
      const splitText = doc.splitTextToSize(textToDraw, pageWidth - (margin * 2) - 10);
      doc.text(splitText, margin + 5, finalY);
      finalY += splitText.length * 6 + 8;
    }

    // Notes / Termes de paiement
    if (invoice.notes) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Termes & Notes :', margin + 5, finalY);
      finalY += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      
      const splitNotes = doc.splitTextToSize(invoice.notes, pageWidth - (margin * 2) - 10);
      doc.text(splitNotes, margin + 5, finalY);
      finalY += splitNotes.length * 4.5;
    }

    // 6. Signatures & Footer
    currentY = Math.max(finalY + 15, pageHeight - margin - 35);

    // Lines for signature
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.4);
    doc.line(margin + 10, currentY - 2, margin + 65, currentY - 2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Signature du Client', margin + 12, currentY + 4);

    doc.save(`Facture_${invoice.invoiceNumber}_${invoice.clientName.replace(/\s+/g, '_')}.pdf`);
  } catch (error) {
    console.error('Error generating invoice PDF:', error);
    alert('Erreur lors de la génération de la facture PDF.');
  }
};

export const generateFurnishedStayPDF = (stay: any) => {
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 12;
    let currentY = margin;

    // Header Background Accent Line
    doc.setFillColor(0, 33, 94); // Deep navy blue
    doc.rect(0, 0, pageWidth, 6, 'F');
    doc.setFillColor(249, 115, 22); // Orange accent
    doc.rect(0, 6, pageWidth, 2, 'F');

    currentY = 12;

    // Logo + Agency Header
    const logoScale = 0.5;
    drawLogo(doc, margin, currentY, logoScale);

    // Agency Header Info
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(0, 33, 94);
    doc.text('COUMBA FONDE IMMO', margin + 32, currentY + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(249, 115, 22);
    doc.text('GESTION IMMOBILIÈRE - APPARTEMENTS MEUBLÉS', margin + 32, currentY + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Cité Gabon Villa N° 380 - Rufisque, Sénégal', margin + 32, currentY + 16.5);
    doc.text('Tél : +221 77 551 96 83 | Email : coumbafonde@gmail.com', margin + 32, currentY + 20.5);
    doc.text('NINEA : 005265071 / RCCM : SN-DKR.2014-19303', margin + 32, currentY + 24.5);

    currentY += 28;

    // Main Header Line
    doc.setDrawColor(0, 33, 94);
    doc.setLineWidth(0.8);
    doc.line(margin, currentY, pageWidth - margin, currentY);

    currentY += 6;

    // Title Box: FICHE DE SÉJOUR - CONTRAT DE LOCATION APPARTEMENT MEUBLÉ
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 15, 3, 3, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 15, 3, 3, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(0, 33, 94);
    doc.text('FICHE DE SÉJOUR - APPARTEMENT MEUBLÉ', pageWidth / 2, currentY + 6, { align: 'center' });
    
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const numText = stay.contractNumber ? `CONTRAT N° : ${stay.contractNumber} | ` : '';
    let formattedDate = stay.date || '';
    if (stay.date) {
      try {
        const d = new Date(stay.date.includes('T') ? stay.date : `${stay.date}T00:00:00`);
        if (!isNaN(d.getTime())) {
          formattedDate = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
        }
      } catch (e) {
        console.warn('Date parsing fallback:', e);
      }
    }
    doc.text(`${numText}DATE : ${formattedDate}`, pageWidth / 2, currentY + 11.5, { align: 'center' });

    currentY += 19;

    // 1. INFORMATION CLIENT BOX
    doc.setFillColor(0, 33, 94);
    doc.rect(margin, currentY, pageWidth - (margin * 2), 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('1. INFORMATION DU CLIENT', margin + 4, currentY + 4.5);

    currentY += 6.5;

    const clientBoxHeight = 22;
    doc.setFillColor(250, 250, 250);
    doc.rect(margin, currentY, pageWidth - (margin * 2), clientBoxHeight, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, currentY, pageWidth - (margin * 2), clientBoxHeight, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    
    // Row 1
    doc.text('NOM COMPLET :', margin + 5, currentY + 6);
    doc.setFont('helvetica', 'bold');
    doc.text(stay.clientName || '.......................................................................', margin + 35, currentY + 6);

    // Row 2
    doc.setFont('helvetica', 'bold');
    doc.text('TÉLÉPHONE :', margin + 5, currentY + 14);
    doc.setFont('helvetica', 'normal');
    doc.text(stay.clientPhone || '......................................', margin + 32, currentY + 14);

    doc.setFont('helvetica', 'bold');
    doc.text('CNI / PASSPORT :', margin + 100, currentY + 14);
    doc.setFont('helvetica', 'normal');
    doc.text(stay.clientIdentity || '......................................', margin + 135, currentY + 14);

    currentY += clientBoxHeight + 5;

    // 2. DÉTAILS DU SÉJOUR ET LOGEMENT BOX
    doc.setFillColor(0, 33, 94);
    doc.rect(margin, currentY, pageWidth - (margin * 2), 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('2. DÉTAILS DU SÉJOUR ET DU LOGEMENT', margin + 4, currentY + 4.5);

    currentY += 6.5;

    const stayBoxHeight = stay.propertyName ? 34 : 30;
    doc.setFillColor(250, 250, 250);
    doc.rect(margin, currentY, pageWidth - (margin * 2), stayBoxHeight, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, currentY, pageWidth - (margin * 2), stayBoxHeight, 'D');

    // Durée (saisie libre)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('DURÉE DU SÉJOUR :', margin + 5, currentY + 7);

    const rawDuration = (stay.stayDuration || '').trim();
    const rawCustomDuration = (stay.customDuration || '').trim();
    const durationText = (rawDuration === 'AUTRE' && rawCustomDuration)
      ? rawCustomDuration
      : (rawDuration && rawCustomDuration && !rawDuration.toLowerCase().includes(rawCustomDuration.toLowerCase())
        ? `${rawDuration} (${rawCustomDuration})`
        : (rawDuration || rawCustomDuration));

    doc.setFont('helvetica', durationText ? 'bold' : 'normal');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(durationText || '............................................................', margin + 40, currentY + 7);

    // Housing Type
    const housingY = currentY + 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('TYPE DE LOGEMENT :', margin + 5, housingY);

    const normalizedHousing = (stay.housingType || '').trim().toUpperCase();
    const housingTypes = ['APPARTEMENT', 'STUDIO', 'STUDIO MEUBLÉ'];
    let houseX = margin + 42;
    housingTypes.forEach((ht) => {
      const isSelected = ht === 'STUDIO'
        ? normalizedHousing === 'STUDIO'
        : ht === 'STUDIO MEUBLÉ'
          ? normalizedHousing === 'STUDIO MEUBLÉ' || normalizedHousing === 'STUDIO MEUBLE'
          : normalizedHousing.includes('APPARTEMENT');

      doc.setDrawColor(0, 33, 94);
      doc.setFillColor(isSelected ? 0 : 255, isSelected ? 33 : 255, isSelected ? 94 : 255);
      doc.rect(houseX, housingY - 3.2, 3.5, 3.5, isSelected ? 'FD' : 'D');

      if (isSelected) {
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(7);
        doc.text('X', houseX + 0.8, housingY - 0.5);
      }

      doc.setFont('helvetica', isSelected ? 'bold' : 'normal');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(ht, houseX + 4.8, housingY - 0.4);

      houseX += ht === 'APPARTEMENT' ? 32 : (ht === 'STUDIO' ? 22 : 34);
    });

    if (stay.propertyName) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`Logement : ${stay.propertyName}`, margin + 42, currentY + 21.5);
    }

    // Amount
    const amountY = stay.propertyName ? currentY + 29 : currentY + 25;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(0, 33, 94);
    doc.text('MONTANT DU PAIEMENT :', margin + 5, amountY);
    doc.setFontSize(11);
    doc.setTextColor(22, 101, 52); // Bold green
    doc.text(`${safeToLocaleString(stay.amount)} FCFA`, margin + 55, amountY);

    currentY += stayBoxHeight + 5;

    // 3. CONDITIONS ENUMÉRÉES DE LOCATION
    doc.setFillColor(0, 33, 94);
    doc.rect(margin, currentY, pageWidth - (margin * 2), 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('3. CONDITIONS DU CONTRAT DE LOCATION', margin + 4, currentY + 4.5);

    currentY += 6.5;

    const conditions = [
      "1. Interdiction de fumer à l'intérieur des chambres.",
      "2. Interdiction d'amener des animaux sans accord préalable.",
      "3. Interdiction absolue de sous-louer le logement.",
      "4. Obligation de respecter la tranquillité du voisinage.",
      "5. Le locataire est responsable de toute casse, perte ou dégradation du mobilier.",
      "6. Les réparations dues à une mauvaise utilisation sont entièrement à sa charge.",
      "7. En cas de manquement grave aux règles, le bailleur peut rompre le contrat immédiatement.",
      "8. La société dégage toute responsabilité en cas d'incident lié à la consommation de drogue ou prostitution.",
      "9. En cas de non-respect ou faute commise par le locataire, l'agence engagera des poursuites judiciaires."
    ];

    const condBoxHeight = 50;
    doc.setFillColor(255, 255, 255);
    doc.rect(margin, currentY, pageWidth - (margin * 2), condBoxHeight, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, currentY, pageWidth - (margin * 2), condBoxHeight, 'D');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);

    let condY = currentY + 4.5;
    conditions.forEach((cond) => {
      doc.text(cond, margin + 4, condY);
      condY += 5;
    });

    currentY += condBoxHeight + 5;

    // 4. HIGHLIGHTED NOTA BENE BOX (User Explicit Requirement)
    doc.setFillColor(254, 243, 199); // Amber background
    doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 14, 3, 3, 'F');
    doc.setDrawColor(245, 158, 11); // Amber border
    doc.setLineWidth(0.8);
    doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 14, 3, 3, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(180, 83, 9);
    doc.text('NOTA BENE :', margin + 5, currentY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(180, 83, 9);
    doc.text("• Une nuitée s'arrête à 12h (Midi).", margin + 32, currentY + 5.5);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(120, 53, 15);
    doc.text("Option spécialement conçue pour la gestion de mon appartement meublé - Coumba Fonde Immo.", margin + 32, currentY + 10.5);

    currentY += 18;

    // 5. ACCEPTATION TERMES
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('ACCEPTEZ-VOUS LES TERMES ET CONDITIONS DE CE CONTRAT ?', margin, currentY);

    // OUI
    doc.setDrawColor(0, 33, 94);
    doc.setFillColor(stay.acceptTerms !== false ? 0 : 255, stay.acceptTerms !== false ? 33 : 255, stay.acceptTerms !== false ? 94 : 255);
    doc.rect(margin + 120, currentY - 3, 4, 4, stay.acceptTerms !== false ? 'FD' : 'D');
    if (stay.acceptTerms !== false) {
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.text('X', margin + 120.8, currentY + 0.2);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('OUI', margin + 126, currentY);

    // NON
    doc.setDrawColor(0, 33, 94);
    doc.setFillColor(stay.acceptTerms === false ? 0 : 255, stay.acceptTerms === false ? 33 : 255, stay.acceptTerms === false ? 94 : 255);
    doc.rect(margin + 140, currentY - 3, 4, 4, stay.acceptTerms === false ? 'FD' : 'D');
    if (stay.acceptTerms === false) {
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.text('X', margin + 140.8, currentY + 0.2);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('NON', margin + 146, currentY);

    currentY += 12;

    // 6. SIGNATURES
    const sigWidth = (pageWidth - (margin * 2) - 15) / 2;

    // Client signature box
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(margin, currentY, sigWidth, 24, 2, 2, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, currentY, sigWidth, 24, 2, 2, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('SIGNATURE DU CLIENT :', margin + 4, currentY + 5);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('(Lu et approuvé)', margin + 4, currentY + 9);

    // Agency signature box
    const agencySigX = margin + sigWidth + 15;
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(agencySigX, currentY, sigWidth, 24, 2, 2, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(agencySigX, currentY, sigWidth, 24, 2, 2, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(0, 33, 94);
    doc.text("SIGNATURE DE L'AGENCE :", agencySigX + 4, currentY + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Coumba Fonde Immo', agencySigX + 4, currentY + 9);

    currentY += 28;

    // BON SÉJOUR FOOTER BANNER
    doc.setFillColor(0, 33, 94);
    doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 9, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text('★   BON SÉJOUR AVEC COUMBA FONDE IMMO   ★', pageWidth / 2, currentY + 6, { align: 'center' });

    // Footer contact notes
    addFooter(doc, '380');

    const cleanClientName = (stay.clientName || 'Client').replace(/[^a-zA-Z0-9_\-]/g, '_');
    const fileName = `Contrat_Meuble_${cleanClientName}_${stay.date || 'date'}.pdf`;
    doc.save(fileName);
  } catch (error) {
    console.error('Error generating furnished stay PDF:', error);
    alert('Erreur lors de la génération de la fiche de séjour PDF.');
  }
};
