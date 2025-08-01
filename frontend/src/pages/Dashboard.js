import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { pipelineAPI } from '../services/api';

const Dashboard = () => {
  const { data: healthData, isLoading: healthLoading } = useQuery(
    'health',
    pipelineAPI.health,
    { refetchInterval: 30000 }
  );

  const { data: statusData, isLoading: statusLoading } = useQuery(
    'pipelineStatus',
    pipelineAPI.getPipelineStatus,
    { refetchInterval: 10000 }
  );

  const { data: metricsData, isLoading: metricsLoading } = useQuery(
    'metrics',
    pipelineAPI.getMetrics,
    { refetchInterval: 30000 }
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
        return 'success';
      case 'failed':
        return 'error';
      case 'running':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckIcon />;
      case 'failed':
        return <ErrorIcon />;
      case 'running':
        return <PlayIcon />;
      default:
        return <ScheduleIcon />;
    }
  };

  if (healthLoading || statusLoading || metricsLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="200px">
        <CircularProgress />
      </Box>
    );
  }

  const health = healthData?.data;
  const recentRuns = statusData?.data || [];
  const metrics = metricsData?.data;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Pipeline Dashboard
      </Typography>

      {/* Health Status */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                System Health
              </Typography>
              {health?.status === 'healthy' ? (
                <Alert severity="success">
                  All services are running normally
                </Alert>
              ) : (
                <Alert severity="error">
                  Some services are experiencing issues
                </Alert>
              )}
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2">
                  Redis: {health?.services?.redis || 'Unknown'}
                </Typography>
                <Typography variant="body2">
                  Celery: {health?.services?.celery || 'Unknown'}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Metrics Overview */}
      {metrics && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Runs
                </Typography>
                <Typography variant="h4">
                  {metrics.overall?.total_runs || 0}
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
                  {metrics.overall?.success_rate || 0}%
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Records Processed
                </Typography>
                <Typography variant="h4">
                  {metrics.overall?.total_records_processed?.toLocaleString() || 0}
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
                  {metrics.overall?.failed_runs || 0}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Recent Pipeline Runs */}
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Pipeline Runs
              </Typography>
              {recentRuns.length === 0 ? (
                <Typography variant="body2" color="textSecondary">
                  No recent pipeline runs found
                </Typography>
              ) : (
                <Box>
                  {recentRuns.slice(0, 10).map((run, index) => (
                    <Box
                      key={run.run_id}
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        py: 1,
                        borderBottom: index < 9 ? '1px solid #eee' : 'none',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        {getStatusIcon(run.status)}
                        <Box>
                          <Typography variant="body1">
                            {run.table_name}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            {new Date(run.timestamp).toLocaleString()}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Typography variant="body2">
                          {run.records_processed.toLocaleString()} records
                        </Typography>
                        <Chip
                          label={run.status}
                          color={getStatusColor(run.status)}
                          size="small"
                        />
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;