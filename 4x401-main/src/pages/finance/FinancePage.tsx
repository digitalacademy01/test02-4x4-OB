import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Tabs, TabList, TabTrigger, TabContent } from '../../components/ui/Tabs';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Plus, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

const incomeCategories = ['Service Income', 'Other Income', 'Commission', 'Interest'];
const expenseCategories = ['Office Rent', 'Electricity', 'Internet', 'Salary', 'Marketing', 'Printing Cost', 'Operational Expense', 'Miscellaneous'];

export function FinancePage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    type: 'income',
    category: '',
    amount: 0,
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchTransactions();
  }, [user]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('income_expenses')
        .select('*')
        .order('date', { ascending: false })
        .limit(100);
      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('income_expenses').insert({
        ...formData,
        created_by: user?.id,
      });
      if (error) throw error;
      setShowAddModal(false);
      setFormData({ type: 'income', category: '', amount: 0, description: '', date: new Date().toISOString().split('T')[0] });
      fetchTransactions();
    } catch (error) {
      console.error('Error adding transaction:', error);
    }
  };

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const profit = totalIncome - totalExpense;

  const categoryOptions = formData.type === 'income'
    ? incomeCategories.map(c => ({ value: c, label: c }))
    : expenseCategories.map(c => ({ value: c, label: c }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Finance</h1>
          <p className="text-muted-foreground">Track income, expenses and profit</p>
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Transaction
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground">Total Income</p>
                <p className="mt-2 text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</p>
              </div>
              <TrendingUp className="h-10 w-10 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground">Total Expense</p>
                <p className="mt-2 text-2xl font-bold text-red-600">{formatCurrency(totalExpense)}</p>
              </div>
              <TrendingDown className="h-10 w-10 text-red-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground">Net Profit</p>
                <p className={`mt-2 text-2xl font-bold ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(profit)}
                </p>
              </div>
              <DollarSign className="h-10 w-10 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <Tabs defaultTab="all">
            <TabList>
              <TabTrigger value="all">All</TabTrigger>
              <TabTrigger value="income">Income</TabTrigger>
              <TabTrigger value="expense">Expense</TabTrigger>
            </TabList>
            <TabContent value="all">
              <TransactionTable transactions={transactions} loading={loading} />
            </TabContent>
            <TabContent value="income">
              <TransactionTable transactions={transactions.filter(t => t.type === 'income')} loading={loading} />
            </TabContent>
            <TabContent value="expense">
              <TransactionTable transactions={transactions.filter(t => t.type === 'expense')} loading={loading} />
            </TabContent>
          </Tabs>
        </CardHeader>
      </Card>

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Transaction" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Type</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="income"
                  checked={formData.type === 'income'}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value, category: '' })}
                  className="h-4 w-4"
                />
                Income
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="expense"
                  checked={formData.type === 'expense'}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value, category: '' })}
                  className="h-4 w-4"
                />
                Expense
              </label>
            </div>
          </div>
          <Select
            label="Category *"
            options={[{ value: '', label: 'Select Category' }, ...categoryOptions]}
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
          />
          <Input
            label="Amount *"
            type="number"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
            required
          />
          <Input
            label="Date *"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
          />
          <Input
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function TransactionTable({ transactions, loading }: { transactions: any[]; loading: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Description</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <TableRow><TableCell colSpan={5} className="text-center">Loading...</TableCell></TableRow>
        ) : transactions.length === 0 ? (
          <TableRow><TableCell colSpan={5} className="text-center">No transactions found</TableCell></TableRow>
        ) : (
          transactions.map((t) => (
            <TableRow key={t.id}>
              <TableCell>{formatDate(t.date)}</TableCell>
              <TableCell>
                <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${t.type === 'income' ? 'bg-green-100 text-green-800 dark:bg-green-900/20' : 'bg-red-100 text-red-800 dark:bg-red-900/20'}`}>
                  {t.type}
                </span>
              </TableCell>
              <TableCell>{t.category}</TableCell>
              <TableCell className={t.type === 'income' ? 'text-green-600' : 'text-red-600'}>
                {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
              </TableCell>
              <TableCell>{t.description || '-'}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
