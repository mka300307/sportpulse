import { useEffect, useState } from 'react'
import type {BudgetTransaction } from '../types'
import { requireSupabase } from '../lib/supabase'



function useTransactions(){const [rows,setRows]=useState<BudgetTransaction[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');async function load(){setLoading(true);try{const {data,error}=await requireSupabase().from('budget_transactions').select('*').order('transaction_date',{ascending:false});if(error)throw error;setRows((data||[]) as BudgetTransaction[])}catch(e){setError(e instanceof Error?e.message:'Gagal memuat transaksi')}finally{setLoading(false)}}useEffect(()=>{load()},[]);return{rows,loading,error,load,setError}}

export default useTransactions