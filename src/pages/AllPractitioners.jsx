import { useState, useEffect, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import {
  fetchFilteredPractitioners,
  fetchTotalPractitionerCount,
} from '../util/api.js';
import SearchRegistryComponent from '../components/RegistryComponent.jsx';
import CompareBar from '../components/CompareBar.jsx';
import FullPageSpinner from '../components/FullPageSpinner';
import NavBar from '../components/NavBar.jsx';
import Footer from '../components/Footer.jsx';
import PractitionerSearch from '../components/PractitionerSearch.jsx';
import PageHeader from '../components/baseComponents/PageHeader.jsx';

export default function AllPractitioners() {
  const [practitioners, setPractitioners] = useState([]);
  const [totalPractitioners, setTotalPractitioners] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedForComparison, setSelectedForComparison] = useState(new Map());
  const [searchMatches, setSearchMatches] = useState(null);

  const filteredPractitioners = useMemo(
    () => (searchMatches ? searchMatches.map(match => match.practitioner) : practitioners),
    [practitioners, searchMatches]
  );

  const filters = {
    activities: [],
    sectors: [],
    hazards: [],
    community: '',
  };

  useEffect(() => {
    fetchTotalPractitionerCount(setTotalPractitioners);
    fetchFilteredPractitioners(filters, data => {
      setPractitioners(data);
      setLoading(false);
    });
  }, []);

  const handleComparisonSelect = (practitionerId, isSelected) => {
    setSelectedForComparison(prev => {
      const newMap = new Map(prev);
      if (isSelected) {
        const practitioner = practitioners.find(
          p => p.airtableRecId === practitionerId
        );
        if (practitioner) {
          newMap.set(practitionerId, practitioner);
        }
      } else {
        newMap.delete(practitionerId);
      }
      return newMap;
    });
  };

  const handleClearSelectedPractitioners = () => {
    setSelectedForComparison(new Map());
  };

  const handleAddFromModal = (newPractitioners) => {
    setSelectedForComparison(prev => {
      const newMap = new Map(prev);
      newPractitioners.forEach(p => {
        newMap.set(p.airtableRecId, p);
      });
      return newMap;
    });
  };

  if (loading) {
    return (
      <>
        <NavBar />
        <FullPageSpinner />
      </>
    );
  }

  return (
    <Box sx={{ bgcolor: '#FFFFFF' }}>
      <NavBar />
      <PageHeader
        title="Registry of Adaptation Practitioners"
        subtitle="Connect with vetted experts to build resilience in your community."
      />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          px: { xs: 2, sm: 6, md: 12 },
          py: 4,
          gap: 1,
        }}
      >
        <Typography
          component="label"
          sx={{
            fontWeight: 400,
            fontSize: '16px',
            color: 'primary.main',
          }}
        >
          Search for an Adaptation Practitioner
        </Typography>
        <PractitionerSearch
          practitioners={practitioners}
          onResultsChange={setSearchMatches}
        />
        {searchMatches && (
          <Typography sx={{ fontSize: 14, color: 'primary.secondary' }}>
            {searchMatches.length === 0
              ? 'No practitioners found. Try fewer words or check the spelling.'
              : `${searchMatches.length} ${searchMatches.length === 1 ? 'practitioner' : 'practitioners'} found`}
          </Typography>
        )}
      </Box>
      <SearchRegistryComponent
        practitioners={filteredPractitioners}
        totalPractitioners={totalPractitioners}
        selectedForComparison={selectedForComparison}
        onComparisonSelect={handleComparisonSelect}
        showMatchBadge={false}
      />
      <Footer />
      <CompareBar
        selectedPractitioners={selectedForComparison}
        onClearAll={handleClearSelectedPractitioners}
        onAddFromModal={handleAddFromModal}
      />
    </Box>
  );
}
