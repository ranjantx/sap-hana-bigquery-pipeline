import React, { useState } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Collapse,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from '@mui/material';
import {
  KeyboardArrowDown,
  KeyboardArrowUp,
  Refresh as RefreshIcon,
  Cancel as CancelIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import toast from 'react-hot-toast';
import { pipelineAPI } from '../services/api';

const Row = ({ run }) => {
  const [open, setOpen] = useState(false);
  const [taskDetailsOpen, setTaskDetailsOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: taskData } = useQuery(
    ['taskStatus', run.run_id],
    () => pipelineAPI.getTaskStatus(run.run_id),
    {
      enabled: run.status === 'submitted' || run.status === 'running',
      refetchInterval: 5000,
    }
  );

  const cancelTaskMutation = useMutation(pipelineAPI.cancelTask, {
    onSuccess: () => {
      toast.success('Task cancelled successfully');
      queryClient.invalidateQueries('pipelineStatus');
    },
    onError: (error) => {
      toast.error(`Failed to cancel task: ${error.response?.data?.detail || error.message}`);
    },
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
        return 'success';
      case 'failed':
        return 'error';
      case 'running':
      case 'submitted':
        return 'warning';
      default:
        return 'default';
    }
  };

  const canCancel = run.status === 'submitted' || run.status === 'running';

  return (
    <>
      <TableRow sx={{ '& > *': { borderBottom: 'unset' } }}>
        <TableCell>
          <IconButton
            aria-label="expand row"
            size="small"
            onClick={() => setOpen(!open)}
          >
            {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
          </IconButton>
        </TableCell>
        <TableCell component="th" scope="row">
          {run.table_name}
        </TableCell>
        <TableCell>
          <Chip
            label={run.status}
            color={getStatusColor(run.status)}
            size="small"
          />
        </TableCell>
        <TableCell align="right">{run.records_processed.toLocaleString()}</TableCell>
        <TableCell>{new Date(run.timestamp).toLocaleString()}</TableCell>
        <TableCell>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <IconButton
              size="small"
              onClick={() => setTaskDetailsOpen(true)}
              color="primary"
            >
              <ViewIcon />
            </IconButton>
            {canCancel && (
              <IconButton
                size="small"
                onClick={() => cancelTaskMutation.mutate(run.run_id)}
                color="error"
                disabled={cancelTaskMutation.isLoading}
              >
                <CancelIcon />
              </IconButton>
            )}
          </Box>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={6}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ margin: 1 }}>
              <Typography variant="h6" gutterBottom component="div">
                Details
              </Typography>
              <Table size="small" aria-label="details">
                <TableBody>
                  <TableRow>
                    <TableCell component="th" scope="row">Run ID</TableCell>
                    <TableCell>{run.run_id}</TableCell>
                  </TableRow>
                  {run.error_message && (
                    <TableRow>
                      <TableCell component="th" scope="row">Error</TableCell>
                      <TableCell>
                        <Typography variant="body2" color="error">
                          {run.error_message}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {taskData?.data && (
                    <TableRow>
                      <TableCell component="th" scope="row">Task Status</TableCell>
                      <TableCell>
                        <pre>{JSON.stringify(taskData.data, null, 2)}</pre>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>

      {/* Task Details Dialog */}
      <Dialog
        open={taskDetailsOpen}
        onClose={() => setTaskDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Task Details - {run.run_id}</DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6">Pipeline Run Information</Typography>
            <Typography><strong>Table:</strong> {run.table_name}</Typography>
            <Typography><strong>Status:</strong> {run.status}</Typography>
            <Typography><strong>Records Processed:</strong> {run.records_processed.toLocaleString()}</Typography>
            <Typography><strong>Timestamp:</strong> {new Date(run.timestamp).toLocaleString()}</Typography>
          </Box>
          
          {taskData?.data && (
            <Box>
              <Typography variant="h6">Task Status</Typography>
              <Paper sx={{ p: 2, bgcolor: 'grey.100' }}>
                <pre>{JSON.stringify(taskData.data, null, 2)}</pre>
              </Paper>
            </Box>
          )}
          
          {run.error_message && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" color="error">Error Message</Typography>
              <Paper sx={{ p: 2, bgcolor: 'error.light', color: 'error.contrastText' }}>
                {run.error_message}
              </Paper>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTaskDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

const PipelineStatus = () => {
  const queryClient = useQueryClient();

  const { data: statusData, isLoading, refetch } = useQuery(
    'pipelineStatus',
    pipelineAPI.getPipelineStatus,
    { refetchInterval: 10000 }
  );

  const handleRefresh = () => {
    refetch();
    toast.success('Status refreshed');
  };

  const runs = statusData?.data || [];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Pipeline Status
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={handleRefresh}
          disabled={isLoading}
        >
          Refresh
        </Button>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Pipeline Runs
              </Typography>
              
              {isLoading ? (
                <Box display="flex" justifyContent="center" p={3}>
                  <CircularProgress />
                </Box>
              ) : runs.length === 0 ? (
                <Typography variant="body2" color="textSecondary">
                  No pipeline runs found
                </Typography>
              ) : (
                <TableContainer component={Paper}>
                  <Table aria-label="pipeline runs table">
                    <TableHead>
                      <TableRow>
                        <TableCell />
                        <TableCell>Table Name</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell align="right">Records</TableCell>
                        <TableCell>Timestamp</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {runs.map((run) => (
                        <Row key={run.run_id} run={run} />
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default PipelineStatus;