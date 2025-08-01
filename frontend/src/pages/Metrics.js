import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  ResponsiveContainer,
} from 'recharts';
import { useQuery } from 'react-query';
import { pipelineAPI } from '../services/api';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const Metrics = () => {
  const { data: metricsData, isLoading } = useQuery(
    'metrics',
    pipelineAPI.getMetrics,
    { refetchInterval: 30000 }
  );

  const { data: statusData } = useQuery(
    'pipelineStatus',
    pipelineAPI.getPipelineStatus,
    { refetchInterval: 30000 }
  );

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="200px">
        <CircularProgress />
      </Box>
    );
  }

  const metrics = metricsData?.data;
  const recentRuns = statusData?.data || [];

  // Prepare data for charts
  const tableMetrics = Object.entries(metrics?.by_table || {}).map(([table, data]) => ({
    table,
    ...data,
    success_rate: data.total_runs > 0 ? (data.successful_runs / data.total_runs * 100).toFixed(1) : 0
  }));

  const statusData_chart = [
    { name: 'Success', value: metrics?.overall?.successful_runs || 0 },
    { name: 'Failed', value: metrics?.overall?.failed_runs || 0 },
  ];

  // Time series data for recent runs
  const timeSeriesData = recentRuns
    .slice(0, 20)
    .reverse()
    .map((run, index) => ({
      run: index + 1,
      records: run.records_processed,
      timestamp: new Date(run.timestamp).toLocaleDateString(),
      table: run.table_name
    }));

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Pipeline Metrics
      </Typography>

      {/* Overall Metrics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Runs
              </Typography>
              <Typography variant="h4">
                {metrics?.overall?.total_runs || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Success Rate
              </Typography>
              <Typography variant="h4" color="success.main">
                {metrics?.overall?.success_rate || 0}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Records
              </Typography>
              <Typography variant="h4">
                {metrics?.overall?.total_records_processed?.toLocaleString() || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Failed Runs
              </Typography>
              <Typography variant="h4" color="error.main">
                {metrics?.overall?.failed_runs || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Success/Failure Pie Chart */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Success vs Failure Rate
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData_chart}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData_chart.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Records Processed Over Time */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Records Processed (Recent Runs)
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="run" />
                  <YAxis />
                  <Tooltip 
                    labelFormatter={(label) => `Run ${label}`}
                    formatter={(value, name) => [value.toLocaleString(), 'Records']}
                  />
                  <Line type="monotone" dataKey="records" stroke="#8884d8" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Table Metrics Bar Chart */}
      {tableMetrics.length > 0 && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Records Processed by Table
                </Typography>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={tableMetrics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="table" />
                    <YAxis />
                    <Tooltip formatter={(value) => value.toLocaleString()} />
                    <Legend />
                    <Bar dataKey="total_records" fill="#8884d8" name="Total Records" />
                    <Bar dataKey="total_runs" fill="#82ca9d" name="Total Runs" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Table Metrics Table */}
      {tableMetrics.length > 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Detailed Table Metrics
                </Typography>
                <TableContainer component={Paper}>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Table Name</TableCell>
                        <TableCell align="right">Total Runs</TableCell>
                        <TableCell align="right">Successful Runs</TableCell>
                        <TableCell align="right">Success Rate</TableCell>
                        <TableCell align="right">Total Records</TableCell>
                        <TableCell>Last Run</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {tableMetrics.map((table) => (
                        <TableRow key={table.table}>
                          <TableCell component="th" scope="row">
                            {table.table}
                          </TableCell>
                          <TableCell align="right">{table.total_runs}</TableCell>
                          <TableCell align="right">{table.successful_runs}</TableCell>
                          <TableCell align="right">
                            <Typography
                              color={parseFloat(table.success_rate) >= 80 ? 'success.main' : 'error.main'}
                            >
                              {table.success_rate}%
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            {table.total_records.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            {table.last_run ? new Date(table.last_run).toLocaleString() : 'Never'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Box>
  );
};

export default Metrics;