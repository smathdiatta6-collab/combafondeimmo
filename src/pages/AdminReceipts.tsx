import React, { useState, useEffect } from 'react';
import { useFirebase } from '../contexts/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Receipt, Trash2, Plus, ArrowLeft, Printer, Download, Edit2, Copy, Search, CreditCard, X, Building, Layers, List, Stamp } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { generateReceiptPDF } from '../utils/pdfGenerator';
import { numberToWordsFrench } from '../utils/numberToWords';
import Logo from '../components/Logo';
import Modal from '../components/Modal';
import StampModal from '../components/StampModal';
import { createNotification } from '../services/NotificationService';

const AdminReceipts: React.FC = () => {
  const { user, isAdmin, loading } = useFirebase();
  const location = useLocation();
  const navigate = useNavigate();
  const [receipts, setReceipts] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const getPreviousMonthDates = () => {
    const now = new Date();
    const firstDayPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayPrev = new Date(now.getFullYear(), now.getMonth(), 0);
    return {
      start: firstDayPrev.toISOString().split('T')[0],
      end: lastDayPrev.toISOString().split('T')[0]
    };
  };

  const prevDates = getPreviousMonthDates();

  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  const parseMonthsFromLabel = (label: string) => {
    const monthsList = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    const found: string[] = [];
    monthsList.forEach(m => {
      if (label.toLowerCase().includes(m.toLowerCase())) {
        found.push(m);
      }
    });
    return found;
  };

  const parseYearFromLabel = (label: string) => {
    const match = label.match(/\b(20\d{2})\b/);
    return match ? parseInt(match[1]) : new Date().getFullYear();
  };

  const handleMonthCheckboxChange = (month: string, checked: boolean) => {
    let updatedMonths = [...selectedMonths];
    if (checked) {
      if (!updatedMonths.includes(month)) {
        updatedMonths.push(month);
      }
    } else {
      updatedMonths = updatedMonths.filter(m => m !== month);
    }
    
    const monthsList = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    updatedMonths.sort((a, b) => monthsList.indexOf(a) - monthsList.indexOf(b));
    
    setSelectedMonths(updatedMonths);
    updateReceiptPeriodFromMonths(updatedMonths, selectedYear);
  };

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    updateReceiptPeriodFromMonths(selectedMonths, year);
  };

  const updateReceiptPeriodFromMonths = (monthsToUse: string[], year: number) => {
    if (monthsToUse.length === 0) {
      setNewReceipt(prev => ({
        ...prev,
        periodLabel: 'un mois',
      }));
      return;
    }

    const monthsMap: { [key: string]: number } = {
      'Janvier': 0, 'Février': 1, 'Mars': 2, 'Avril': 3, 'Mai': 4, 'Juin': 5,
      'Juillet': 6, 'Août': 7, 'Septembre': 8, 'Octobre': 9, 'Novembre': 10, 'Décembre': 11
    };

    const activeIndices = monthsToUse.map(m => monthsMap[m]).sort((a, b) => a - b);
    const minIndex = activeIndices[0];
    const maxIndex = activeIndices[activeIndices.length - 1];

    const startDate = new Date(year, minIndex, 1);
    const endDate = new Date(year, maxIndex + 1, 0);

    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];

    let label = '';
    if (monthsToUse.length === 1) {
      label = `un mois de ${monthsToUse[0]} ${year}`;
    } else {
      label = `mois de ${monthsToUse.join(', ')} ${year}`;
    }

    setNewReceipt(prev => ({
      ...prev,
      periodLabel: label,
      periodStart: start,
      periodEnd: end
    }));
  };

  const [newReceipt, setNewReceipt] = useState({ 
    clientName: '', 
    bailleurName: '',
    amount: 0, 
    amountInWords: '',
    date: new Date().toISOString().split('T')[0], 
    periodStart: prevDates.start,
    periodEnd: prevDates.end,
    contractId: '',
    paymentMethodId: 'Especes', 
    reference: '',
    prestations: 0,
    timbre: 0,
    caution: 0,
    cautionLabel: '',
    cautionMonths: 0,
    periodLabel: 'un mois',
    propertyAddress: '',
    status: 'En attente',
    requestedBy: '',
    customTitle: '',
    boldClientName: true,
    boldAmountInWords: false,
    boldOccupyText: false,
    boldPeriodLabel: true,
    boldPropertyAddress: true,
    boldPeriodDates: false,
    boldFaitA: false,
    includeStamp: true,
    includePaidStamp: true,
    leaveDateDotted: false
  });
  const [showStampModal, setShowStampModal] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [groupByBailleur, setGroupByBailleur] = useState<boolean>(true);

  const [contractsLoaded, setContractsLoaded] = useState(false);
  const [reportToProcess, setReportToProcess] = useState<any>(null);
  const [selectedReportItems, setSelectedReportItems] = useState<number[]>([]);
  const [bulkRequestedBy, setBulkRequestedBy] = useState('');
  const [bulkLeaveDateDotted, setBulkLeaveDateDotted] = useState(false);

  useEffect(() => {
    if (user && isAdmin) {
      fetchReceipts();
      fetchContracts();
      fetchPayments();
    }
  }, [user, isAdmin]);

  const fetchContracts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'contracts'));
      setContracts(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setContractsLoaded(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'contracts');
      setContractsLoaded(true);
    }
  };

  useEffect(() => {
    const total = (newReceipt.amount || 0) + (newReceipt.prestations || 0) + (newReceipt.timbre || 0) + (newReceipt.caution || 0);
    const words = numberToWordsFrench(total);
    if (newReceipt.amountInWords !== words) {
      setNewReceipt(prev => ({
        ...prev,
        amountInWords: words
      }));
    }
  }, [newReceipt.amount, newReceipt.prestations, newReceipt.timbre, newReceipt.caution, newReceipt.amountInWords]);

  useEffect(() => {
    // Check if we came from a monthly report
    if (location.state && location.state.fromReport && location.state.reportData && contractsLoaded) {
      const report = location.state.reportData;
      // Clear state immediately to prevent multiple triggers
      navigate(location.pathname, { replace: true, state: {} });
      setReportToProcess(report);
      setSelectedReportItems(report.items.map((_: any, i: number) => i)); // Select all by default
    }
  }, [location.state, contractsLoaded]);

  const handleBulkReceipts = async () => {
    if (!reportToProcess || selectedReportItems.length === 0) return;

    const confirmBulk = window.confirm(`Voulez-vous enregistrer les ${selectedReportItems.length} quittances sélectionnées ?`);
    if (!confirmBulk) return;

    const months: { [key: string]: number } = {
      'Janvier': 0, 'Février': 1, 'Mars': 2, 'Avril': 3, 'Mai': 4, 'Juin': 5,
      'Juillet': 6, 'Août': 7, 'Septembre': 8, 'Octobre': 9, 'Novembre': 10, 'Décembre': 11
    };

    let start = '';
    let end = '';
    const monthName = Object.keys(months).find(m => reportToProcess.mois?.includes(m));
    if (monthName !== undefined) {
      const yearMatch = reportToProcess.mois?.match(/\d{4}/);
      const year = yearMatch ? parseInt(yearMatch[0]) : new Date().getFullYear();
      const monthIndex = months[monthName];
      start = new Date(year, monthIndex, 1).toISOString().split('T')[0];
      end = new Date(year, monthIndex + 1, 0).toISOString().split('T')[0];
    }

    try {
      const selectedItems = reportToProcess.items.filter((_: any, i: number) => selectedReportItems.includes(i));
      
      const batchPromises = selectedItems.map((item: any) => {
        const amount = Number(item.montantPaye) || 0;
        const clientName = `${item.prenoms || ''} ${item.nom || ''}`.trim();
        
        // Find associated contract if possible
        const contract = contracts.find(c => 
          c.clientName?.toLowerCase().includes((item.nom || '').toLowerCase()) ||
          (item.nom || '').toLowerCase().includes(c.clientName?.toLowerCase())
        );

        return addDoc(collection(db, 'receipts'), {
          clientName: clientName,
          bailleurName: reportToProcess.chez || '',
          amount: amount,
          amountInWords: numberToWordsFrench(amount),
          date: bulkLeaveDateDotted ? '' : (reportToProcess.date || new Date().toISOString().split('T')[0]),
          leaveDateDotted: bulkLeaveDateDotted,
          periodStart: start,
          periodEnd: end,
          contractId: contract?.id || '',
          paymentMethodId: 'Especes',
          reference: '',
          prestations: 0,
          timbre: 0,
          caution: 0,
          cautionLabel: '',
          cautionMonths: 0,
          periodLabel: `un mois de ${reportToProcess.mois.split(' ')[0]}`,
          propertyAddress: `Cité BATA chez ${reportToProcess.chez}`,
          status: 'En attente',
          requestedBy: bulkRequestedBy,
          customTitle: '',
          boldClientName: true,
          boldAmountInWords: false,
          boldOccupyText: false,
          boldPeriodLabel: true,
          boldPropertyAddress: true,
          boldPeriodDates: false,
          boldFaitA: false,
          includeStamp: true,
          includePaidStamp: true,
          createdByUID: user?.uid,
          createdBy: user?.email?.toLowerCase() || '',
          createdByName: user?.displayName || user?.email,
          createdAt: new Date().toISOString()
        });
      });

      await Promise.all(batchPromises);

      await createNotification({
        title: 'Quittances groupées',
        message: `${selectedItems.length} quittances ont été générées pour le bilan de ${reportToProcess.mois}`,
        type: 'payment',
        link: '/admin/quittances'
      });

      alert(`${selectedItems.length} quittances ont été générées avec succès !`);
      setReportToProcess(null);
      setSelectedReportItems([]);
      setBulkRequestedBy('');
      setBulkLeaveDateDotted(false);
      fetchReceipts();
    } catch (error) {
      console.error('Error generating bulk receipts:', error);
      alert('Erreur lors de la génération groupée des quittances.');
    }
  };

  const formatAmount = (val: any) => {
    if (val === undefined || val === null) return "0";
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const fetchReceipts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'receipts'));
      const allReceipts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      
      const currentUserEmail = user?.email?.toLowerCase();
      const fetchedReceipts = allReceipts.filter(r => {
        const itemCreatedBy = (r.createdBy || '').toLowerCase();
        if (currentUserEmail === 'elhadjisillyndiaye@icloud.com') {
          return itemCreatedBy === 'elhadjisillyndiaye@icloud.com';
        } else {
          return itemCreatedBy === '' || itemCreatedBy === 'smathdiatta6@gmail.com';
        }
      });

      // Sort alphabetically by bailleur name then client name
      fetchedReceipts.sort((a, b) => {
        const bA = (a.bailleurName || '').toLowerCase();
        const bB = (b.bailleurName || '').toLowerCase();
        if (bA < bB) return -1;
        if (bA > bB) return 1;
        
        const cA = (a.clientName || '').toLowerCase();
        const cB = (b.clientName || '').toLowerCase();
        return cA.localeCompare(cB);
      });
      setReceipts(fetchedReceipts);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'receipts');
    }
  };

  const fetchPayments = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'paymentMethods'));
      setPayments(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'paymentMethods');
    }
  };

  const handleAddReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateDoc(doc(db, 'receipts', editingId), { 
          ...newReceipt, 
          paymentMethodId: 'Especes',
          updatedByUID: user?.uid || '',
          updatedByName: user?.displayName || user?.email || 'Admin',
          updatedAt: new Date().toISOString()
        });
        alert('Quittance mise à jour avec succès !');
      } else {
        await addDoc(collection(db, 'receipts'), { 
          ...newReceipt, 
          paymentMethodId: 'Especes', 
          reference: '',
          createdByUID: user?.uid || '',
          createdBy: user?.email?.toLowerCase() || '',
          createdByName: user?.displayName || user?.email || 'Admin',
          createdAt: new Date().toISOString()
        });

        await createNotification({
          title: 'Nouvelle quittance',
          message: `Une quittance de ${formatAmount(newReceipt.amount)} FCFA a été générée pour ${newReceipt.clientName}`,
          type: 'payment',
          link: '/admin/quittances'
        });

        alert('Quittance enregistrée avec succès !');
      }
      setSelectedMonths([]);
      setSelectedYear(new Date().getFullYear());
      setNewReceipt({ 
        clientName: '', 
        bailleurName: '',
        amount: 0, 
        amountInWords: '',
        date: new Date().toISOString().split('T')[0], 
        periodStart: prevDates.start,
        periodEnd: prevDates.end,
        contractId: '',
        paymentMethodId: 'Especes', 
        reference: '',
        prestations: 0,
        timbre: 0,
        caution: 0,
        cautionLabel: '',
        cautionMonths: 0,
        periodLabel: 'un mois',
        propertyAddress: '',
        status: 'En attente',
        requestedBy: '',
        customTitle: '',
        boldClientName: true,
        boldAmountInWords: false,
        boldOccupyText: false,
        boldPeriodLabel: true,
        boldPropertyAddress: true,
        boldPeriodDates: false,
        boldFaitA: false,
        includeStamp: true,
        includePaidStamp: true,
        leaveDateDotted: false
      });
      setIsAdding(false);
      setEditingId(null);
      fetchReceipts();
    } catch (error) {
      handleFirestoreError(error, editingId ? OperationType.UPDATE : OperationType.CREATE, 'receipts');
    }
  };

  const handleEditClick = (receipt: any) => {
    const label = receipt.periodLabel || '';
    setSelectedMonths(parseMonthsFromLabel(label));
    setSelectedYear(parseYearFromLabel(label));
    setNewReceipt({
      clientName: receipt.clientName || '',
      bailleurName: receipt.bailleurName || '',
      amount: receipt.amount || 0,
      amountInWords: receipt.amountInWords || '',
      date: receipt.date || '',
      periodStart: receipt.periodStart || '',
      periodEnd: receipt.periodEnd || '',
      contractId: receipt.contractId || '',
      paymentMethodId: receipt.paymentMethodId || 'Especes',
      reference: receipt.reference || '',
      prestations: receipt.prestations || 0,
      timbre: receipt.timbre || 0,
      caution: receipt.caution || 0,
      cautionLabel: receipt.cautionLabel || '',
      cautionMonths: receipt.cautionMonths || (receipt.caution && receipt.amount ? Math.round(receipt.caution / receipt.amount) : 0),
      periodLabel: receipt.periodLabel || 'un mois',
      propertyAddress: receipt.propertyAddress || '',
      status: receipt.status || 'En attente',
      requestedBy: receipt.requestedBy || '',
      customTitle: receipt.customTitle || '',
      boldClientName: receipt.boldClientName !== undefined ? receipt.boldClientName : true,
      boldAmountInWords: receipt.boldAmountInWords !== undefined ? receipt.boldAmountInWords : false,
      boldOccupyText: receipt.boldOccupyText !== undefined ? receipt.boldOccupyText : false,
      boldPeriodLabel: receipt.boldPeriodLabel !== undefined ? receipt.boldPeriodLabel : true,
      boldPropertyAddress: receipt.boldPropertyAddress !== undefined ? receipt.boldPropertyAddress : true,
      boldPeriodDates: receipt.boldPeriodDates !== undefined ? receipt.boldPeriodDates : false,
      boldFaitA: receipt.boldFaitA !== undefined ? receipt.boldFaitA : false,
      includeStamp: receipt.includeStamp !== false,
      includePaidStamp: receipt.includePaidStamp !== false,
      leaveDateDotted: receipt.leaveDateDotted !== undefined ? !!receipt.leaveDateDotted : !receipt.date
    });
    setEditingId(receipt.id);
    setIsAdding(true);
  };

  const handleDuplicate = (receipt: any) => {
    const label = receipt.periodLabel || '';
    setSelectedMonths(parseMonthsFromLabel(label));
    setSelectedYear(parseYearFromLabel(label));
    setNewReceipt({
      clientName: `${receipt.clientName} (Copie)`,
      bailleurName: receipt.bailleurName || '',
      amount: receipt.amount || 0,
      amountInWords: receipt.amountInWords || '',
      date: new Date().toISOString().split('T')[0],
      periodStart: receipt.periodStart || '',
      periodEnd: receipt.periodEnd || '',
      contractId: receipt.contractId || '',
      paymentMethodId: receipt.paymentMethodId || 'Especes',
      reference: '',
      prestations: receipt.prestations || 0,
      timbre: receipt.timbre || 0,
      caution: receipt.caution || 0,
      cautionLabel: receipt.cautionLabel || '',
      cautionMonths: receipt.cautionMonths || (receipt.caution && receipt.amount ? Math.round(receipt.caution / receipt.amount) : 0),
      periodLabel: receipt.periodLabel || 'un mois',
      propertyAddress: receipt.propertyAddress || '',
      status: 'En attente',
      requestedBy: receipt.requestedBy || '',
      customTitle: receipt.customTitle || '',
      boldClientName: receipt.boldClientName !== undefined ? receipt.boldClientName : true,
      boldAmountInWords: receipt.boldAmountInWords !== undefined ? receipt.boldAmountInWords : false,
      boldOccupyText: receipt.boldOccupyText !== undefined ? receipt.boldOccupyText : false,
      boldPeriodLabel: receipt.boldPeriodLabel !== undefined ? receipt.boldPeriodLabel : true,
      boldPropertyAddress: receipt.boldPropertyAddress !== undefined ? receipt.boldPropertyAddress : true,
      boldPeriodDates: receipt.boldPeriodDates !== undefined ? receipt.boldPeriodDates : false,
      boldFaitA: receipt.boldFaitA !== undefined ? receipt.boldFaitA : false,
      includeStamp: receipt.includeStamp !== false,
      includePaidStamp: receipt.includePaidStamp !== false,
      leaveDateDotted: !!receipt.leaveDateDotted || !receipt.date
    });
    setEditingId(null);
    setIsAdding(true);
  };

  const handleDeleteReceipt = async (id: string) => {
    if (window.confirm('Voulez-vous vraiment supprimer cette quittance ?')) {
      try {
        await deleteDoc(doc(db, 'receipts', id));
        fetchReceipts();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `receipts/${id}`);
      }
    }
  };

  const handleDownloadPDF = (receipt: any) => {
    const contract = contracts.find(c => c.id === receipt.contractId);
    const paymentMethod = payments.find(p => p.id === receipt.paymentMethodId);
    generateReceiptPDF(receipt, contract, paymentMethod);
  };

  const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  const yearsArray = Array.from({ length: 11 }, (_, i) => (new Date().getFullYear() - 5 + i).toString());

  const filteredReceipts = receipts.filter(receipt => {
    const searchLower = searchTerm.toLowerCase();
    const periodLabel = (receipt.periodLabel || '').toLowerCase();
    const date = receipt.date || '';
    
    // Monthly Filtering
    const monthMatch = !filterMonth || periodLabel.includes(filterMonth.toLowerCase());
    const yearMatch = !filterYear || date.includes(filterYear) || periodLabel.includes(filterYear);

    if (!monthMatch || !yearMatch) return false;

    return (
      (receipt.clientName || '').toLowerCase().includes(searchLower) ||
      (receipt.bailleurName || '').toLowerCase().includes(searchLower) ||
      (receipt.propertyAddress || '').toLowerCase().includes(searchLower) ||
      date.toLowerCase().includes(searchLower)
    );
  });

  const receiptsGroupedByBailleur = React.useMemo<{ [bailleur: string]: any[] }>(() => {
    const groups: { [bailleur: string]: any[] } = {};
    filteredReceipts.forEach(receipt => {
      const b = (receipt.bailleurName || '').trim() || 'Bailleur non spécifié';
      if (!groups[b]) {
        groups[b] = [];
      }
      groups[b].push(receipt);
    });
    return groups;
  }, [filteredReceipts]);

  const handleRemoveDuplicates = async () => {
    if (!window.confirm('Voulez-vous vraiment supprimer les quittances en double (même client, même montant, même période) ?')) return;
    
    const seen = new Set();
    const duplicates = [];
    
    for (const receipt of receipts) {
      // Use a more comprehensive key to identify real duplicates
      const key = `${receipt.clientName}-${receipt.amount}-${receipt.periodStart}-${receipt.periodEnd}-${receipt.periodLabel}`;
      if (seen.has(key)) {
        duplicates.push(receipt.id);
      } else {
        seen.add(key);
      }
    }
    
    if (duplicates.length === 0) {
      alert('Aucun doublon trouvé.');
      return;
    }
    
    if (window.confirm(`${duplicates.length} doublon(s) trouvé(s). Supprimer ?`)) {
      try {
        await Promise.all(duplicates.map(id => deleteDoc(doc(db, 'receipts', id))));
        alert('Doublons supprimés avec succès.');
        fetchReceipts();
      } catch (error) {
        console.error('Error removing duplicates:', error);
        alert('Erreur lors de la suppression des doublons.');
      }
    }
  };

  const handleDeleteAllReceipts = async () => {
    const confirmFirst = window.confirm("ATTENTION ! Voulez-vous vraiment supprimer TOUTES les quittances de l'application ? Cette action est définitive et irréversible !");
    if (!confirmFirst) return;

    const confirmSecond = window.prompt("Pour confirmer la suppression de TOUTES les quittances, veuillez saisir le mot 'SUPPRIMER' en majuscules :");
    if (confirmSecond !== 'SUPPRIMER') {
      alert("Suppression annulée. Le mot de confirmation est incorrect.");
      return;
    }

    try {
      if (receipts.length === 0) {
        alert("Aucune quittance à supprimer.");
        return;
      }

      await Promise.all(receipts.map(receipt => deleteDoc(doc(db, 'receipts', receipt.id))));
      alert("Toutes les quittances ont été supprimées avec succès !");
      fetchReceipts();
    } catch (error) {
      console.error('Error deleting all receipts:', error);
      alert('Erreur lors de la suppression collective des quittances.');
    }
  };

  const handlePayReceipt = async (receipt: any) => {
    if (!window.confirm(`Confirmer le paiement en espèces de ${formatAmount(receipt.amount)} FCFA pour ${receipt.clientName} (${receipt.periodLabel || 'ce mois'}) ?`)) return;

    try {
      // 1. Update receipt status
      await updateDoc(doc(db, 'receipts', receipt.id), { 
        status: 'Payé',
        paymentMethodId: 'Especes',
        paidAt: new Date().toISOString()
      });

      // 2. Update contract status if exists
      if (receipt.contractId) {
        await updateDoc(doc(db, 'contracts', receipt.contractId), { status: 'Payé' });
      }

      await createNotification({
        title: 'Paiement reçu',
        message: `Paiement de ${formatAmount(receipt.amount)} FCFA reçu pour ${receipt.clientName}`,
        type: 'payment',
        link: '/admin/quittances'
      });

      alert('Quittance marquée comme payée !');
      fetchReceipts();
      fetchContracts();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `receipts/${receipt.id}`);
    }
  };

  const handlePeriodLabelChange = (label: string) => {
    const months: { [key: string]: number } = {
      'Janvier': 0, 'Février': 1, 'Mars': 2, 'Avril': 3, 'Mai': 4, 'Juin': 5,
      'Juillet': 6, 'Août': 7, 'Septembre': 8, 'Octobre': 9, 'Novembre': 10, 'Décembre': 11
    };

    let start = '';
    let end = '';

    const monthName = Object.keys(months).find(m => label.includes(m));
    
    if (monthName !== undefined) {
      const year = new Date().getFullYear();
      const monthIndex = months[monthName];
      const startDate = new Date(year, monthIndex, 1);
      const endDate = new Date(year, monthIndex + 1, 0);
      
      // Format as YYYY-MM-DD for input type="date"
      start = startDate.toISOString().split('T')[0];
      end = endDate.toISOString().split('T')[0];
    } else if (label === 'un mois') {
      const prev = getPreviousMonthDates();
      start = prev.start;
      end = prev.end;
    }

    setNewReceipt(prev => ({
      ...prev,
      periodLabel: label,
      periodStart: start || prev.periodStart,
      periodEnd: end || prev.periodEnd
    }));
  };

  const totalTenantsCount = Array.from(new Set(receipts.map(r => r.clientName))).filter(Boolean).length;
  const totalReceiptsCount = receipts.length;

  if (loading) return <div className="pt-32 text-center">Chargement...</div>;
  if (!user || !isAdmin) return <Navigate to="/" />;

  return (
    <div className="pt-32 pb-24 min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/admin" className="flex items-center gap-2 text-gray-600 hover:text-blue-600 font-medium mb-8 transition-colors group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          Retour au Dashboard
        </Link>

        <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
          <div className="flex items-center gap-6">
            <Logo className="h-16" />
            <div>
              <h1 className="text-4xl font-bold text-gray-900">Quittances</h1>
              <div className="flex items-center gap-3 mt-1">
                <div className="flex items-center gap-1.5 bg-blue-50 px-3 py-1 rounded-full">
                  <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></span>
                  <p className="text-blue-700 font-bold text-sm">{totalTenantsCount} Locataires</p>
                </div>
                <div className="flex items-center gap-1.5 bg-gray-100 px-3 py-1 rounded-full">
                  <p className="text-gray-600 font-bold text-sm">{totalReceiptsCount} Quittances</p>
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => setShowStampModal(true)}
              className="bg-white text-blue-900 border border-blue-200 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-50 transition-all shadow-sm"
              title="Configurer ou prévisualiser le cachet officiel et signature"
            >
              <Stamp size={20} className="text-blue-600" />
              Gérer le cachet
            </button>
            <button
              onClick={handleRemoveDuplicates}
              className="bg-red-50 text-red-600 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-red-100 transition-all border border-red-200"
            >
              <Trash2 size={20} />
              Supprimer Doublons
            </button>
            <button
              onClick={handleDeleteAllReceipts}
              className="bg-red-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-red-700 transition-all shadow-md"
            >
              <Trash2 size={20} />
              Tout supprimer
            </button>
            <button
              onClick={() => {
                setSelectedMonths([]);
                setSelectedYear(new Date().getFullYear());
                if (isAdding && editingId) {
                  setEditingId(null);
                  setNewReceipt({ 
                    clientName: '', 
                    bailleurName: '',
                    amount: 0, 
                    amountInWords: '',
                    date: new Date().toISOString().split('T')[0], 
                    periodStart: prevDates.start,
                    periodEnd: prevDates.end,
                    contractId: '', 
                    paymentMethodId: 'Especes', 
                    reference: '',
                    propertyAddress: '',
                    prestations: 0,
                    timbre: 0,
                    caution: 0,
                    cautionLabel: '',
                    cautionMonths: 0,
                    periodLabel: 'un mois',
                    status: 'En attente',
                    requestedBy: '',
                    customTitle: '',
                    boldClientName: true,
                    boldAmountInWords: false,
                    boldOccupyText: false,
                    boldPeriodLabel: true,
                    boldPropertyAddress: true,
                    boldPeriodDates: false,
                    boldFaitA: false,
                    includeStamp: true,
                    includePaidStamp: true,
                    leaveDateDotted: false
                  });
                }
                setIsAdding(!isAdding);
              }}
              className="bg-blue-900 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-800 transition-all shadow-lg"
            >
              <Plus size={20} />
              {isAdding && editingId ? 'Annuler l\'édition' : 'Générer une quittance'}
            </button>
          </div>
        </div>

        {reportToProcess && (
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-blue-100 mb-12 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Générer les quittances</h3>
                <p className="text-gray-500">Sélectionnez les locataires pour le bilan de {reportToProcess.mois}</p>
              </div>
              <button 
                onClick={() => {
                  setReportToProcess(null);
                  setSelectedReportItems([]);
                }}
                className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600 transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4 max-h-[400px] overflow-y-auto mb-8 pr-2 custom-scrollbar">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl mb-2">
                <input
                  type="checkbox"
                  id="select-all"
                  className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  checked={selectedReportItems.length === reportToProcess.items.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedReportItems(reportToProcess.items.map((_: any, i: number) => i));
                    } else {
                      setSelectedReportItems([]);
                    }
                  }}
                />
                <label htmlFor="select-all" className="font-bold text-gray-700 cursor-pointer">Tout sélectionner</label>
              </div>

              <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 mb-6 space-y-4">
                <div>
                  <label className="block text-sm font-bold text-amber-900 mb-2">Demandé par (Pour ce lot)</label>
                  <select
                    className="w-full px-5 py-4 bg-white border-none rounded-2xl focus:ring-2 focus:ring-amber-500 outline-none transition-all appearance-none font-bold text-amber-900"
                    value={bulkRequestedBy}
                    onChange={(e) => setBulkRequestedBy(e.target.value)}
                  >
                    <option value="">-- Sélectionner le demandeur --</option>
                    <option value="OMAR">OMAR</option>
                    <option value="MBODJ">MBODJ</option>
                    <option value="AMY">AMY</option>
                  </select>
                </div>
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="w-5 h-5 rounded border-amber-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    checked={bulkLeaveDateDotted}
                    onChange={(e) => setBulkLeaveDateDotted(e.target.checked)}
                  />
                  <span className="text-sm font-bold text-amber-950">
                    Laisser la date du jour en pointillés (...... / ...... / 20......)
                  </span>
                </label>
              </div>

              {reportToProcess.items.map((item: any, index: number) => (
                <div 
                  key={index} 
                  className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                    selectedReportItems.includes(index) 
                      ? 'border-blue-200 bg-blue-50/50' 
                      : 'border-gray-100 bg-white hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <input
                      type="checkbox"
                      id={`item-${index}`}
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={selectedReportItems.includes(index)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedReportItems([...selectedReportItems, index]);
                        } else {
                          setSelectedReportItems(selectedReportItems.filter(i => i !== index));
                        }
                      }}
                    />
                    <label htmlFor={`item-${index}`} className="cursor-pointer">
                      <div className="font-bold text-gray-900">{item.prenoms} {item.nom}</div>
                      <div className="text-sm text-gray-500">{formatAmount(item.montantPaye)} FCFA</div>
                    </label>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      Number(item.montantPaye) > 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                    }`}>
                      {Number(item.montantPaye) > 0 ? 'Payé' : 'Non payé'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-4">
              <button
                onClick={handleBulkReceipts}
                disabled={selectedReportItems.length === 0}
                className="flex-1 bg-blue-900 text-white py-4 rounded-2xl font-bold hover:bg-blue-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Receipt size={20} />
                Générer {selectedReportItems.length} quittance(s)
              </button>
              <button
                onClick={() => {
                  setReportToProcess(null);
                  setSelectedReportItems([]);
                }}
                className="px-8 py-4 bg-gray-100 text-gray-600 rounded-2xl font-bold hover:bg-gray-200 transition-all"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="mb-8 space-y-4">
          <div className="relative max-w-5xl mx-auto flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={24} />
              <input
                type="text"
                placeholder="Rechercher un locataire, une adresse ou une date..."
                className="w-full pl-16 pr-8 py-5 bg-white border-none rounded-[2rem] shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all text-lg"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex gap-4 w-full md:w-auto">
              <select
                className="flex-1 md:w-48 px-4 py-4 bg-white border-none rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold text-gray-700 h-[60px] md:h-auto"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
              >
                <option value="">Tous les mois</option>
                {months.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              
              <select
                className="flex-1 md:w-40 px-4 py-4 bg-white border-none rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold text-gray-700 h-[60px] md:h-auto"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
              >
                <option value="">Années</option>
                {yearsArray.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              
              {(filterMonth || filterYear || searchTerm) && (
                <button
                  onClick={() => {
                    setFilterMonth('');
                    setFilterYear('');
                    setSearchTerm('');
                  }}
                  className="px-6 py-4 bg-gray-200 text-gray-600 rounded-2xl hover:bg-gray-300 transition-all font-bold flex items-center justify-center h-[60px] md:h-auto"
                  title="Réinitialiser les filtres"
                >
                  <X size={24} />
                </button>
              )}
            </div>
          </div>

          {/* Grouping Toggle Selector */}
          <div className="flex flex-wrap items-center justify-between gap-4 max-w-5xl mx-auto bg-white p-4 rounded-2xl border border-gray-150 shadow-sm mt-4">
            <p className="text-xs font-black text-gray-500 uppercase tracking-widest font-mono flex items-center gap-2">
              <Building size={14} className="text-blue-900" />
              Organisation de l'affichage :
            </p>
            <div className="flex bg-gray-100 p-1 rounded-xl gap-1 items-center border border-gray-200">
              <button
                type="button"
                onClick={() => setGroupByBailleur(true)}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-black rounded-lg transition-all ${
                  groupByBailleur
                    ? 'bg-blue-900 text-white shadow'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
                }`}
              >
                <Layers size={14} />
                Regrouper par bailleur
              </button>
              <button
                type="button"
                onClick={() => setGroupByBailleur(false)}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-black rounded-lg transition-all ${
                  !groupByBailleur
                    ? 'bg-blue-900 text-white shadow'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
                }`}
              >
                <List size={14} />
                Liste continue (À plat)
              </button>
            </div>
          </div>
        </div>

        <Modal
          isOpen={isAdding}
          onClose={() => {
            setIsAdding(false);
            setEditingId(null);
            setSelectedMonths([]);
            setSelectedYear(new Date().getFullYear());
            setNewReceipt({ 
              clientName: '', 
              bailleurName: '',
              amount: 0, 
              amountInWords: '',
              date: new Date().toISOString().split('T')[0], 
              periodStart: prevDates.start,
              periodEnd: prevDates.end,
              contractId: '', 
              paymentMethodId: 'Especes', 
              reference: '',
              prestations: 0,
              timbre: 0,
              caution: 0,
              cautionLabel: '',
              cautionMonths: 0,
              periodLabel: 'un mois',
              propertyAddress: '',
              status: 'En attente',
              requestedBy: '',
              customTitle: '',
              boldClientName: true,
              boldAmountInWords: false,
              boldOccupyText: false,
              boldPeriodLabel: true,
              boldPropertyAddress: true,
              boldPeriodDates: false,
              boldFaitA: false,
              includeStamp: true,
              includePaidStamp: true,
              leaveDateDotted: false
            });
          }}
          title={editingId ? 'Modifier la Quittance' : 'Nouvelle Quittance'}
        >
          <form onSubmit={handleAddReceipt} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Nom du Client (Locataire)</label>
              <input
                type="text"
                required
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.clientName}
                onChange={(e) => setNewReceipt({ ...newReceipt, clientName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Bailleur (Propriétaire)</label>
              <input
                type="text"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.bailleurName}
                onChange={(e) => setNewReceipt({ ...newReceipt, bailleurName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Montant (FCFA)</label>
              <input
                type="number"
                required
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.amount}
                onChange={(e) => {
                  const amt = parseInt(e.target.value) || 0;
                  setNewReceipt(prev => {
                    const cautionAmt = prev.cautionMonths > 0 ? amt * prev.cautionMonths : prev.caution;
                    return { 
                      ...prev, 
                      amount: amt,
                      caution: cautionAmt,
                      amountInWords: numberToWordsFrench(amt)
                    };
                  });
                }}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Montant en lettres (Généré automatiquement)</label>
              <input
                type="text"
                readOnly
                className="w-full px-5 py-4 bg-gray-100 border-none rounded-2xl focus:ring-0 outline-none cursor-not-allowed font-bold text-gray-700"
                value={newReceipt.amountInWords}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Période du</label>
              <input
                type="date"
                required
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.periodStart}
                onChange={(e) => setNewReceipt({ ...newReceipt, periodStart: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Période au</label>
              <input
                type="date"
                required
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.periodEnd}
                onChange={(e) => setNewReceipt({ ...newReceipt, periodEnd: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Maison située à (Adresse)</label>
              <input
                type="text"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="Adresse de la maison"
                value={newReceipt.propertyAddress}
                onChange={(e) => setNewReceipt({ ...newReceipt, propertyAddress: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 border-t border-gray-100 pt-6 mt-4 space-y-4">
              <span className="text-lg font-bold text-blue-900 block">Choisir les mois payés (Sélection multiple)</span>
              
              <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-2xl w-fit">
                <span className="text-sm text-gray-600 font-bold">Année de facturation :</span>
                <select
                  value={selectedYear}
                  onChange={(e) => handleYearChange(parseInt(e.target.value))}
                  className="px-4 py-2 bg-white border border-gray-200 rounded-xl font-bold text-blue-950 focus:ring-2 focus:ring-blue-500 text-sm outline-none cursor-pointer"
                >
                  {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 3 + i).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 bg-gray-50 p-5 rounded-[2rem]">
                {['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'].map((m) => (
                  <label 
                    key={m} 
                    className={`flex items-center justify-center py-3.5 px-2 rounded-2xl border text-xs font-extrabold cursor-pointer transition-all select-none text-center ${
                      selectedMonths.includes(m)
                        ? 'bg-blue-900 text-white border-blue-900 shadow-lg shadow-blue-900/20 scale-[1.02]'
                        : 'bg-white text-gray-700 border-gray-100 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={selectedMonths.includes(m)}
                      onChange={(e) => handleMonthCheckboxChange(m, e.target.checked)}
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Période / Libellé de paiement du document (Modifiable librement)</label>
              <input
                type="text"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all font-semibold text-gray-900 placeholder-gray-400"
                placeholder="Ex: un mois de Janvier, mois de Janvier et Février, etc."
                value={newReceipt.periodLabel}
                onChange={(e) => setNewReceipt({ ...newReceipt, periodLabel: e.target.value })}
              />
              <p className="text-xs text-gray-400 font-medium ml-1">
                Ajustez le texte ci-dessus si vous souhaitez ajouter des détails spécifiques à la période payée.
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Prestations (FCFA)</label>
              <input
                type="number"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.prestations}
                onChange={(e) => setNewReceipt({ ...newReceipt, prestations: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Timbre (FCFA)</label>
              <input
                type="number"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.timbre}
                onChange={(e) => setNewReceipt({ ...newReceipt, timbre: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Caution (Nombre de mois)</label>
              <input
                type="number"
                min="0"
                step="1"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="Ex: 2"
                value={newReceipt.cautionMonths || 0}
                onChange={(e) => {
                  const months = parseInt(e.target.value) || 0;
                  setNewReceipt(prev => {
                    const calculatedCaution = months * (prev.amount || 0);
                    const calculatedLabel = months > 0 ? `${months} mois de caution` : '';
                    return {
                      ...prev,
                      cautionMonths: months,
                      caution: calculatedCaution,
                      cautionLabel: calculatedLabel
                    };
                  });
                }}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Libellé de la caution (Rempli automatiquement)</label>
              <input
                type="text"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="Ex: 2 mois de caution"
                value={newReceipt.cautionLabel || ''}
                onChange={(e) => setNewReceipt({ ...newReceipt, cautionLabel: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Montant Caution (Calculé automatiquement, modifiable)</label>
              <input
                type="number"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={newReceipt.caution || 0}
                onChange={(e) => setNewReceipt({ ...newReceipt, caution: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Date du Paiement (Date du jour)</label>
              <input
                type="date"
                disabled={!!newReceipt.leaveDateDotted}
                className={`w-full px-5 py-4 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${
                  newReceipt.leaveDateDotted ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-50'
                }`}
                value={newReceipt.leaveDateDotted ? '' : (newReceipt.date || '')}
                onChange={(e) => setNewReceipt({ ...newReceipt, date: e.target.value, leaveDateDotted: e.target.value === '' })}
              />
              <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1 ml-1">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  checked={!!newReceipt.leaveDateDotted || !newReceipt.date}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setNewReceipt(prev => ({
                      ...prev,
                      leaveDateDotted: checked,
                      date: checked ? '' : (prev.date || new Date().toISOString().split('T')[0])
                    }));
                  }}
                />
                <span className="text-xs font-bold text-blue-900">
                  Laisser la date du jour en pointillés (...... / ...... / 20......)
                </span>
              </label>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Statut de la Quittance</label>
              <select
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none"
                value={newReceipt.status}
                onChange={(e) => setNewReceipt({ ...newReceipt, status: e.target.value })}
              >
                <option value="Payé">Payé (Déjà réglé)</option>
                <option value="En attente">En attente (À payer plus tard)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Demandé par (OMAR / MBODJ / AMY)</label>
              <select
                className="w-full px-5 py-4 bg-amber-50 border-none rounded-2xl focus:ring-2 focus:ring-amber-500 outline-none transition-all appearance-none font-bold text-amber-900"
                value={newReceipt.requestedBy}
                onChange={(e) => setNewReceipt({ ...newReceipt, requestedBy: e.target.value })}
              >
                <option value="">-- Sélectionner le demandeur --</option>
                <option value="OMAR">OMAR</option>
                <option value="MBODJ">MBODJ</option>
                <option value="AMY">AMY</option>
              </select>
            </div>

            <div className="md:col-span-2 border-t border-gray-100 pt-6 mt-4 space-y-4">
              <h3 className="text-lg font-bold text-blue-900">Personnalisation du titre & du style</h3>
              
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 ml-1">
                  Titre personnalisé du document (Laisser vide pour le titre automatique)
                </label>
                <input
                  type="text"
                  className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 placeholder-gray-400 font-medium"
                  placeholder="Ex: QUITTANCE DE LOYER, REÇU DE CAUTION, FACTURE, etc."
                  value={newReceipt.customTitle || ''}
                  onChange={(e) => setNewReceipt({ ...newReceipt, customTitle: e.target.value })}
                />
              </div>

              <div className="space-y-3">
                <label className="text-sm font-bold text-gray-700 ml-1 block">
                  Phrases ou éléments à mettre en gras (Bold) sur le PDF
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 bg-gray-50 p-5 rounded-2xl">
                  <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={newReceipt.boldClientName !== false}
                      onChange={(e) => setNewReceipt({ ...newReceipt, boldClientName: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">Nom du locataire (M. ...)</span>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={!!newReceipt.boldAmountInWords}
                      onChange={(e) => setNewReceipt({ ...newReceipt, boldAmountInWords: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">Montant en toutes lettres</span>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={!!newReceipt.boldOccupyText}
                      onChange={(e) => setNewReceipt({ ...newReceipt, boldOccupyText: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">Libellé d'occupation</span>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={newReceipt.boldPeriodLabel !== false}
                      onChange={(e) => setNewReceipt({ ...newReceipt, boldPeriodLabel: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">Période (un mois, etc.)</span>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={newReceipt.boldPropertyAddress !== false}
                      onChange={(e) => setNewReceipt({ ...newReceipt, boldPropertyAddress: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">Adresse de la maison</span>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={!!newReceipt.boldPeriodDates}
                      onChange={(e) => setNewReceipt({ ...newReceipt, boldPeriodDates: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">Dates de la période</span>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer select-none sm:col-span-2 md:col-span-3">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={!!newReceipt.boldFaitA}
                      onChange={(e) => setNewReceipt({ ...newReceipt, boldFaitA: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">Lieu et Date de signature (Fait à ...)</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Cachets & Signature sur Quittance */}
            <div className="md:col-span-2 space-y-3">
              {/* Cachet 1: Agence Coumba Fonde Immo */}
              <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Stamp size={20} />
                    </div>
                    <div>
                      <label className="flex items-center gap-2.5 cursor-pointer font-bold text-gray-900 text-sm">
                        <input
                          type="checkbox"
                          className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          checked={newReceipt.includeStamp !== false}
                          onChange={(e) => setNewReceipt({ ...newReceipt, includeStamp: e.target.checked })}
                        />
                        <span>Cachet Officiel Agence COUMBA FONDE IMMO</span>
                      </label>
                      <p className="text-xs text-blue-800/80 mt-1 font-mono">
                        RC : SN-DKR.2014-A-193003 • NINEA : 005265071 • Tél : +221 551 96 83 (avec signature Gérance)
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowStampModal(true)}
                    className="bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors self-start sm:self-auto shrink-0 shadow-sm"
                  >
                    <Stamp size={14} />
                    Gérer les 2 cachets
                  </button>
                </div>
              </div>

              {/* Cachet 2: PAYÉ */}
              <div className="bg-red-50/70 border border-red-200 rounded-2xl p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <span className="font-black text-xs">PAYÉ</span>
                    </div>
                    <div>
                      <label className="flex items-center gap-2.5 cursor-pointer font-bold text-gray-900 text-sm">
                        <input
                          type="checkbox"
                          className="w-5 h-5 rounded border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer"
                          checked={newReceipt.includePaidStamp !== false}
                          onChange={(e) => setNewReceipt({ ...newReceipt, includePaidStamp: e.target.checked })}
                        />
                        <span>Apposer le tampon encreur rouge « PAYÉ »</span>
                      </label>
                      <p className="text-xs text-red-800/80 mt-1">
                        Cachet rectangulaire incliné attestant du paiement acquitté avec date et mention de l'agence.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4 md:col-span-2 pt-4">
              <button type="submit" className="flex-1 bg-blue-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-800 transition-all shadow-lg">
                {editingId ? 'Mettre à jour' : 'Générer'}
              </button>
              <button type="button" onClick={() => {
                setIsAdding(false);
                setEditingId(null);
                setSelectedMonths([]);
                setSelectedYear(new Date().getFullYear());
                setNewReceipt({ 
                  clientName: '', 
                  bailleurName: '',
                  amount: 0, 
                  amountInWords: '',
                  date: new Date().toISOString().split('T')[0], 
                  periodStart: prevDates.start,
                  periodEnd: prevDates.end,
                  contractId: '', 
                  paymentMethodId: 'Especes', 
                  reference: '',
                  prestations: 0,
                  timbre: 0,
                  caution: 0,
                  cautionLabel: '',
                  cautionMonths: 0,
                  periodLabel: 'un mois',
                  propertyAddress: '',
                  status: 'En attente',
                  requestedBy: '',
                  customTitle: '',
                  boldClientName: true,
                  boldAmountInWords: false,
                  boldOccupyText: false,
                  boldPeriodLabel: true,
                  boldPropertyAddress: true,
                  boldPeriodDates: false,
                  boldFaitA: false,
                  includeStamp: true,
                  includePaidStamp: true,
                  leaveDateDotted: false
                });
              }} className="px-8 py-4 bg-gray-100 text-gray-600 rounded-2xl font-bold hover:bg-gray-200 transition-all">
                Annuler
              </button>
            </div>
          </form>
        </Modal>

        {groupByBailleur ? (
          <div className="space-y-12">
            {(Object.entries(receiptsGroupedByBailleur) as [string, any[]][]).map(([bailleur, groupedList]) => (
              <div key={bailleur} className="space-y-6">
                <div className="flex items-center gap-3 border-b border-gray-200 pb-3 mt-6">
                  <div className="w-10 h-10 bg-blue-50 text-blue-900 rounded-xl flex items-center justify-center">
                    <Building size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-gray-900 uppercase tracking-wide">
                      {bailleur}
                    </h2>
                    <p className="text-xs text-gray-400 font-bold">
                      {groupedList.length} quittance{groupedList.length > 1 ? 's' : ''} enregistrée{groupedList.length > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {groupedList.map((receipt) => (
                    <div key={receipt.id} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col justify-between group hover:shadow-xl transition-all">
                      <div>
                        <div className="flex justify-between items-start mb-6">
                          <div className="w-14 h-14 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center">
                            <Receipt size={28} />
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleDuplicate(receipt)}
                              className="text-gray-400 hover:text-blue-600 transition-colors"
                              title="Dupliquer la quittance"
                            >
                              <Copy size={20} />
                            </button>
                            <button
                              onClick={() => handleEditClick(receipt)}
                              className="text-gray-400 hover:text-orange-600 transition-colors"
                              title="Modifier la quittance"
                            >
                              <Edit2 size={20} />
                            </button>
                            <button
                              onClick={() => handleDownloadPDF(receipt)}
                              className="text-gray-400 hover:text-blue-600 transition-colors"
                              title="Télécharger PDF"
                            >
                              <Download size={20} />
                            </button>
                            <button
                              onClick={() => handleDeleteReceipt(receipt.id)}
                              className="text-gray-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 size={20} />
                            </button>
                          </div>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-900 mb-1">{receipt.clientName}</h3>
                        {receipt.bailleurName && (
                          <div className="text-blue-600 font-bold text-xs mb-3 flex items-center gap-1 uppercase">
                            <Logo className="h-3 w-auto opacity-70" /> {receipt.bailleurName}
                          </div>
                        )}
                        <div className="flex justify-between items-center mb-4">
                          <p className="text-green-600 font-bold text-lg">{formatAmount((receipt.amount || 0) + (receipt.prestations || 0) + (receipt.timbre || 0) + (receipt.caution || 0))} FCFA</p>
                          <div className="flex items-center gap-1.5">
                            {receipt.includeStamp !== false && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full" title="Cachet officiel apposé sur le PDF">
                                <Stamp size={11} /> Cachet
                              </span>
                            )}
                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                              receipt.status === 'Payé' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                            }`}>
                              {receipt.status || 'Payé'}
                            </span>
                          </div>
                        </div>
                        
                        <div className="space-y-1 text-sm text-gray-500 border-t border-gray-100 pt-3 mt-3">
                          <div className="flex justify-between">
                            <span>Loyer :</span>
                            <span className="font-semibold text-gray-700">{formatAmount(receipt.amount || 0)} FCFA</span>
                          </div>
                          {(receipt.prestations || 0) > 0 && (
                            <div className="flex justify-between">
                              <span>Prestations :</span>
                              <span className="font-semibold text-gray-700">{formatAmount(receipt.prestations)} FCFA</span>
                            </div>
                          )}
                          {(receipt.timbre || 0) > 0 && (
                            <div className="flex justify-between">
                              <span>Timbre :</span>
                              <span className="font-semibold text-gray-700">{formatAmount(receipt.timbre)} FCFA</span>
                            </div>
                          )}
                          {(receipt.caution || 0) > 0 && (
                            <div className="flex justify-between text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                              <span className="font-bold">{receipt.cautionLabel || 'Caution'} :</span>
                              <span className="font-bold">{formatAmount(receipt.caution)} FCFA</span>
                            </div>
                          )}
                          <div className="flex justify-between border-t border-dashed border-gray-200 pt-1 mt-1 font-bold text-gray-800">
                            <span>Total :</span>
                            <span>{formatAmount((receipt.amount || 0) + (receipt.prestations || 0) + (receipt.timbre || 0) + (receipt.caution || 0))} FCFA</span>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm text-gray-500 mt-4">
                          <p className="font-bold text-blue-600">{receipt.periodLabel}</p>
                          <p>Date: {(receipt.leaveDateDotted || !receipt.date) ? '...... / ...... / 20......' : receipt.date}</p>
                        </div>
                      </div>
                      <div className="mt-6 pt-6 border-t border-gray-50 flex flex-col gap-3">
                        {receipt.status === 'En attente' ? (
                          <button
                            onClick={() => handlePayReceipt(receipt)}
                            className="w-full bg-green-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-green-700 transition-all"
                          >
                            <CreditCard size={18} /> Payer (Espèces)
                          </button>
                        ) : (
                          <button
                            onClick={() => handleDownloadPDF(receipt)}
                            className="w-full text-blue-600 font-bold text-sm flex items-center justify-center gap-2 hover:gap-3 transition-all"
                          >
                            Télécharger PDF <Download size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredReceipts.map((receipt) => (
              <div key={receipt.id} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col justify-between group hover:shadow-xl transition-all">
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="w-14 h-14 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center">
                      <Receipt size={28} />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDuplicate(receipt)}
                        className="text-gray-400 hover:text-blue-600 transition-colors"
                        title="Dupliquer la quittance"
                      >
                        <Copy size={20} />
                      </button>
                      <button
                        onClick={() => handleEditClick(receipt)}
                        className="text-gray-400 hover:text-orange-600 transition-colors"
                        title="Modifier la quittance"
                      >
                        <Edit2 size={20} />
                      </button>
                      <button
                        onClick={() => handleDownloadPDF(receipt)}
                        className="text-gray-400 hover:text-blue-600 transition-colors"
                        title="Télécharger PDF"
                      >
                        <Download size={20} />
                      </button>
                      <button
                        onClick={() => handleDeleteReceipt(receipt.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-1">{receipt.clientName}</h3>
                  {receipt.bailleurName && (
                    <div className="text-blue-600 font-bold text-xs mb-3 flex items-center gap-1 uppercase">
                      <Logo className="h-3 w-auto opacity-70" /> {receipt.bailleurName}
                    </div>
                  )}
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-green-600 font-bold text-lg">{formatAmount((receipt.amount || 0) + (receipt.prestations || 0) + (receipt.timbre || 0) + (receipt.caution || 0))} FCFA</p>
                    <div className="flex items-center gap-1.5">
                      {receipt.includeStamp !== false && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full" title="Cachet officiel apposé sur le PDF">
                          <Stamp size={11} /> Cachet
                        </span>
                      )}
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                        receipt.status === 'Payé' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {receipt.status || 'Payé'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-sm text-gray-500 border-t border-gray-100 pt-3 mt-3">
                    <div className="flex justify-between">
                      <span>Loyer :</span>
                      <span className="font-semibold text-gray-700">{formatAmount(receipt.amount || 0)} FCFA</span>
                    </div>
                    {(receipt.prestations || 0) > 0 && (
                      <div className="flex justify-between">
                        <span>Prestations :</span>
                        <span className="font-semibold text-gray-700">{formatAmount(receipt.prestations)} FCFA</span>
                      </div>
                    )}
                    {(receipt.timbre || 0) > 0 && (
                      <div className="flex justify-between">
                        <span>Timbre :</span>
                        <span className="font-semibold text-gray-700">{formatAmount(receipt.timbre)} FCFA</span>
                      </div>
                    )}
                    {(receipt.caution || 0) > 0 && (
                      <div className="flex justify-between text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                        <span className="font-bold">{receipt.cautionLabel || 'Caution'} :</span>
                        <span className="font-bold">{formatAmount(receipt.caution)} FCFA</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-dashed border-gray-200 pt-1 mt-1 font-bold text-gray-800">
                      <span>Total :</span>
                      <span>{formatAmount((receipt.amount || 0) + (receipt.prestations || 0) + (receipt.timbre || 0) + (receipt.caution || 0))} FCFA</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-gray-500 mt-4">
                    <p className="font-bold text-blue-600">{receipt.periodLabel}</p>
                    <p>Date: {(receipt.leaveDateDotted || !receipt.date) ? '...... / ...... / 20......' : receipt.date}</p>
                  </div>
                </div>
                <div className="mt-6 pt-6 border-t border-gray-50 flex flex-col gap-3">
                  {receipt.status === 'En attente' ? (
                    <button
                      onClick={() => handlePayReceipt(receipt)}
                      className="w-full bg-green-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-green-700 transition-all"
                    >
                      <CreditCard size={18} /> Payer (Espèces)
                    </button>
                  ) : (
                    <button
                      onClick={() => handleDownloadPDF(receipt)}
                      className="w-full text-blue-600 font-bold text-sm flex items-center justify-center gap-2 hover:gap-3 transition-all"
                    >
                      Télécharger PDF <Download size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <StampModal
          isOpen={showStampModal}
          onClose={() => setShowStampModal(false)}
        />
      </div>
    </div>
  );
};

export default AdminReceipts;
