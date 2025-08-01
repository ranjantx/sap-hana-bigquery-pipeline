import React, { useState } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress,
} from '@mui/material';
import { PlayArrow as PlayIcon } from '@mui/icons-material';
import { useQuery, useMutation } from 'react-query';
import toast from 'react-hot-toast';
import { pipelineAPI } from '../services/api';

const PipelineConfig = () => {
  const [formData, setFormData] = useState({
    table_name: '',
    watermark_column: '',
    target_table: '',
    batch_size: 10000,
  });

  const { data: tablesData, isLoading: tablesLoading } = useQuery(
    'availableTables',
    pipelineAPI.getAvailableTables
  );

  const runPipelineMutation = useMutation(pipelineAPI.runPipeline, {
    onSuccess: (data) => {
      toast.success(`Pipeline started successfully! Task ID: ${data.data.run_id}`);
      setFormData({
        table_name: '',
        watermark_column: '',
        target_table: '',
        batch_size: 10000,
      });
    },
    onError: (error) => {
      toast.error(`Failed to start pipeline: ${error.response?.data?.detail || error.message}`);
    },
  });

  const runSyncPipelineMutation = useMutation(pipelineAPI.runPipelineSync, {
    onSuccess: (data) => {
      toast.success(`Pipeline completed: ${data.data.records_processed} records processed`);
      setFormData({
        table_name: '',
        watermark_column: '',
        target_table: '',
        batch_size: 10000,
      });
    },
    onError: (error) => {
      toast.error(`Pipeline failed: ${error.response?.data?.detail || error.message}`);
    },
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Auto-fill target table if not set
    if (field === 'table_name' && !formData.target_table) {
      setFormData(prev => ({
        ...prev,
        target_table: value.toLowerCase()
      }));
    }
  };

  const handleTableSelect = (tableName) => {
    const selectedTable = tablesData?.data?.tables?.find(t => t.table_name === tableName);
    if (selectedTable) {
      setFormData(prev => ({
        ...prev,
        table_name: tableName,
        watermark_column: selectedTable.suggested_watermark,
        target_table: tableName.toLowerCase()
      }));
    }
  };

  const handleSubmit = (isSync = false) => {
    if (!formData.table_name || !formData.watermark_column) {
      toast.error('Please fill in required fields');
      return;
    }

    const config = {
      table_name: formData.table_name,
      watermark_column: formData.watermark_column,
      target_table: formData.target_table || formData.table_name.toLowerCase(),
      batch_size: formData.batch_size,
    };

    if (isSync) {
      runSyncPipelineMutation.mutate(config);
    } else {
      runPipelineMutation.mutate(config);
    }
  };

  const availableTables = tablesData?.data?.tables || [];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Pipeline Configuration
      </Typography>

      <Grid container spacing={3}>
        {/* Quick Select from Available Tables */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Select Table
              </Typography>
              {tablesLoading ? (
                <CircularProgress />
              ) : (
                <Grid container spacing={2}>
                  {availableTables.map((table) => (
                    <Grid item xs={12} sm={6} md={4} key={table.table_name}>
                      <Card
                        sx={{
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' },
                          border: formData.table_name === table.table_name ? '2px solid' : '1px solid',
                          borderColor: formData.table_name === table.table_name ? 'primary.main' : 'divider'
                        }}
                        onClick={() => handleTableSelect(table.table_name)}
                      >
                        <CardContent>
                          <Typography variant="h6">{table.table_name}</Typography>
                          <Typography variant="body2" color="textSecondary">
                            {table.description}
                          </Typography>
                          <Typography variant="caption" display="block">
                            Watermark: {table.suggested_watermark}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Manual Configuration */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Manual Configuration
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Table Name *"
                    value={formData.table_name}
                    onChange={(e) => handleInputChange('table_name', e.target.value)}
                    placeholder="e.g., CUSTOMER_DATA"
                  />
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Watermark Column *"
                    value={formData.watermark_column}
                    onChange={(e) => handleInputChange('watermark_column', e.target.value)}
                    placeholder="e.g., LAST_MODIFIED"
                  />
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Target Table (BigQuery)"
                    value={formData.target_table}
                    onChange={(e) => handleInputChange('target_table', e.target.value)}
                    placeholder="e.g., customer_data"
                  />
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Batch Size"
                    value={formData.batch_size}
                    onChange={(e) => handleInputChange('batch_size', parseInt(e.target.value))}
                  />
                </Grid>
              </Grid>

              {formData.table_name && formData.watermark_column && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Configuration ready for table: <strong>{formData.table_name}</strong>
                  <br />
                  Watermark column: <strong>{formData.watermark_column}</strong>
                  <br />
                  Target table: <strong>{formData.target_table || formData.table_name.toLowerCase()}</strong>
                </Alert>
              )}

              <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<PlayIcon />}
                  onClick={() => handleSubmit(false)}
                  disabled={runPipelineMutation.isLoading || !formData.table_name || !formData.watermark_column}
                >
                  {runPipelineMutation.isLoading ? 'Starting...' : 'Run Pipeline (Async)'}
                </Button>
                
                <Button
                  variant="outlined"
                  startIcon={<PlayIcon />}
                  onClick={() => handleSubmit(true)}
                  disabled={runSyncPipelineMutation.isLoading || !formData.table_name || !formData.watermark_column}
                >
                  {runSyncPipelineMutation.isLoading ? 'Running...' : 'Run Pipeline (Sync)'}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default PipelineConfig;