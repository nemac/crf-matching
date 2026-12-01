import {
  Box,
  Container,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
// import {
//   Autocomplete,
//   CircularProgress,
//   TextField,
// } from '@mui/material';
// import LocationOnIcon from '@mui/icons-material/LocationOn';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import FeatureCard from '../components/homePage/FeatureCard.jsx';
import NavBar from '../components/NavBar.jsx';
import Footer from '../components/Footer.jsx';
import {
  fetchOptionsFromAirtable,
  fetchTotalPractitionerCount,
} from '../util/api.js';
import { useEffect, useState } from 'react';
import AltActionButton from '../components/baseComponents/AltActionButton.jsx';
import CallToActionButton from '../components/baseComponents/CallToActionButton.jsx';
import searchbar_background from '../assets/searchbar_background.png';
import PullDownFilter from '../components/baseComponents/PulldownFilter.jsx';
import FilterRemoveTwo from '../components/baseComponents/FilterRemoveTwo.jsx';
import { useNavigate } from 'react-router-dom';
// import { searchLocations, getLocationDetails } from '../util/geocoding';

export default function HomePage() {
  const [totalPractitioners, setTotalPractitioners] = useState(0);
  // const [selectedLocation, setSelectedLocation] = useState(null);
  // const [locationOptions, setLocationOptions] = useState([]);
  // const [locationInputValue, setLocationInputValue] = useState('');
  // const [locationLoading, setLocationLoading] = useState(false);
  const [filters, setFilters] = useState({
    state: [],
    activities: [],
    hazards: [],
    location: [],
  });
  const [availableOptions, setAvailableOptions] = useState({
    state: [],
    activities: [],
    hazards: [],
    location: [],
  });

  // const handleLocationInputChange = async (event, newInputValue, reason) => {
  //   setLocationInputValue(newInputValue);
  //   if (reason !== 'input') return;
  //   if (newInputValue.length >= 3) {
  //     setLocationLoading(true);
  //     const suggestions = await searchLocations(newInputValue);
  //     setLocationOptions(
  //       suggestions.map(s => ({ ...s, fullText: s.text }))
  //     );
  //     setLocationLoading(false);
  //   } else {
  //     setLocationOptions([]);
  //   }
  // };

  // const handleLocationChange = async (event, newValue) => {
  //   if (newValue?.magicKey) {
  //     setLocationLoading(true);
  //     setLocationOptions([]);
  //     const details = await getLocationDetails(newValue.magicKey);
  //     if (details) {
  //       setSelectedLocation(details);
  //       setLocationInputValue(details.fullText);
  //     }
  //     setLocationLoading(false);
  //   } else {
  //     setSelectedLocation(null);
  //   }
  // };

  useEffect(() => {
    fetchTotalPractitionerCount(setTotalPractitioners);
    fetchOptionsFromAirtable(setAvailableOptions);
  }, []);

  const allStatesSelected = availableOptions.state.length > 0 && filters.state.length === availableOptions.state.length;

  const handleFilterChange = (filterKey, newValues) => {
    setFilters(prev => ({ ...prev, [filterKey]: newValues }));
  };

  const handleStateFilterChange = (newValues) => {
    const hasAllOption = newValues.includes('All States and Territories');
    if (hasAllOption && !allStatesSelected) {
      setFilters(prev => ({ ...prev, state: [...availableOptions.state] }));
    } else if (!hasAllOption && allStatesSelected) {
      setFilters(prev => ({ ...prev, state: [] }));
    } else {
      const filtered = newValues.filter(v => v !== 'All States and Territories');
      setFilters(prev => ({ ...prev, state: filtered }));
    }
  };

  const handleClearFilter = filterKey => {
    setFilters(prev => ({ ...prev, [filterKey]: [] }));
  };

  const handleRemoveFilterValue = (filterKey, value) => {
    setFilters(prev => ({
      ...prev,
      [filterKey]: prev[filterKey].filter(v => v !== value),
    }));
  };

  const getFilterText = (filterKey, label) => {
    const count = filters[filterKey].length;
    if (count === 0) return 'Select';
    if (filterKey === 'state' && allStatesSelected) return 'All States and Territories';
    return `${count} ${label} Selected`;
  };

  const homeFilters = [
    { key: 'state', filterName: 'state-filter', label: 'Community State or Territory', selectedLabel: 'State or Territory' },
    { key: 'activities', filterName: 'services filter', label: 'Services Needed', selectedLabel: 'Services' },
    { key: 'hazards', filterName: 'Hazards filter', label: 'Climate Hazards of Concern', selectedLabel: 'Hazards' },
    { key: 'location', filterName: 'location-filter', label: 'Practitioner Location', selectedLabel: 'Location' },
  ];

  const homeFilterLabelSx = {
    fontSize: 14,
    fontWeight: 500,
    color: 'primary.main',
    textAlign: 'left',
    mb: 0.5,
  };

  const navigate = useNavigate();

  return (
    <>
      <NavBar />
      <Container disableGutters maxWidth={false}>
        <Stack direction="column" spacing={8} sx={{ bgcolor: '#FFFFFF' }}>
          {/* background image of search bar */}
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${searchbar_background})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                zIndex: 0,
              },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 394,
            }}
          >
            <Box
              sx={{
                width: '95%',
                minHeight: 250,
                position: 'relative',
                zIndex: 1,
              }}
            >
              <Box sx={{ textAlign: 'center' }}>
                <Typography
                  variant="h1Hero"
                >
                  Registry of Adaptation Practitioners
                </Typography>
                <Typography variant="subtitleHero" component="div">
                  Connect with vetted experts to build resilience in your community
                </Typography>
                <Box
                  sx={{
                    backgroundColor: '#FFFFFFBF',
                    width: { xs: '100%', sm: 'fit-content' },
                    maxWidth: '100%',
                    mx: 'auto',
                    boxSizing: 'border-box',
                    minHeight: 84,
                    borderRadius: 3,
                    px: 2,
                    py: 1,
                    mb: { xs: 4, md: 0 },
                    mt: 4,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                >
                  {/* filter fields */}
                  <Box
                    sx={{
                      width: '100%',
                      maxWidth: { sm: 416, lg: 'none' },
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'center',
                      gap: 2,
                      flexWrap: 'wrap',
                    }}
                  >
                    {homeFilters.map(({ key, filterName, label, selectedLabel }) => (
                      <Box key={key} sx={{ flex: { xs: '1 1 100%', sm: '0 0 200px' }, minWidth: 0 }}>
                        <Typography sx={homeFilterLabelSx}>{label}</Typography>
                        <PullDownFilter
                          filterName={filterName}
                          filterText={getFilterText(key, selectedLabel)}
                          availableOptions={availableOptions[key]}
                          selectedValues={filters[key]}
                          onChange={e => handleFilterChange(key, e.target.value)}
                          boxSx={{ width: '100%', minWidth: 'unset', maxWidth: 'unset' }}
                        />
                        {filters[key].length > 0 && (
                          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5, mt: '4px' }}>
                            <Typography
                              onClick={() => handleClearFilter(key)}
                              sx={{
                                fontSize: 12,
                                color: 'primary.linkBlue',
                                cursor: 'pointer',
                              }}
                            >
                              Clear All
                            </Typography>
                            {filters[key].map(value => (
                              <FilterRemoveTwo
                                key={value}
                                text={value}
                                onDelete={() => handleRemoveFilterValue(key, value)}
                              />
                            ))}
                          </Box>
                        )}
                      </Box>
                    ))}
                    <Box sx={{ flex: { xs: '1 1 100%', lg: '0 0 auto' } }}>
                      <Typography aria-hidden sx={{ ...homeFilterLabelSx, visibility: 'hidden', display: { xs: 'none', lg: 'block' } }}>
                        &nbsp;
                      </Typography>
                      <CallToActionButton
                        buttonSx={{
                          borderRadius: 12,
                        }}
                        onClick={() => {
                          const params = new URLSearchParams();
                          homeFilters.forEach(({ key }) => {
                            if (filters[key].length > 0) {
                              params.set(key, filters[key].join(','));
                            }
                          });
                          navigate(`/Registry?${params.toString()}`);
                        }}
                        iconStart={<SearchIcon />}
                        textSx={{
                          fontSize: 16,
                          fontWeight: 'normal',
                        }}
                        text="Find Practitioners"
                      />
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
          {/*this is where the search bar ends and the browse all start */}
          <Box sx={{ textAlign: 'center', pb: 4 }}>
            <Typography variant="h4">
              Browse all{' '}
              <Box
                component="span"
                sx={{
                  fontWeight: 700,
                  color: 'primary.ctaDarkBlue',
                }}
              >
                {totalPractitioners}
              </Box>{' '}
              practitioners
            </Typography>
            {/* Mid below */}
            <Typography variant="body1" component="div" sx={{ mb: 4 }}>
              A simple, streamlined process to connect you with the expertise
              you need.
            </Typography>
            {/* Button below should be changed once the main practitioners page is done */}
            <AltActionButton
              to="/AllPractitioners"
              text="See all practitioners"
              iconEnd={<ArrowForwardIcon />}
              buttonSx={{ width: { xs: 'calc(100% - 32px)', sm: 'auto' } }}
            />
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              px: { xs: 2, md: '96px' },
            }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: {xs: 0, md:3 },
                backgroundColor: 'primary.sectionBg',
                border: '1px solid #E1F5FE',
                borderRadius: 2,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    p: 0.5,
                    mb: 4,
                  }}
                >
                  <Typography
                    variant="h3"
                    sx={{
                      textAlign: 'center',
                    }}
                  >
                    How the Registry Works
                  </Typography>
                </Box>
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', md: 'row' },
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 6,
                  py: 0.5,
                }}
              >
                <FeatureCard
                  icon={<SearchIcon sx={{ color: '#FFFFFF', fontSize: 24 }} />}
                  title="Search and Filter"
                  description="Use our guided search to find practitioners with the right expertise and focus for your needs."
                />
                <FeatureCard
                  icon={
                    <PeopleOutlineOutlinedIcon
                      sx={{ color: '#FFFFFF', fontSize: 24 }}
                    />
                  }
                  title="Review Profiles"
                  description="Explore detailed profiles, including specailizations, community focus and work examples."
                />
                <FeatureCard
                  icon={
                    <HandshakeOutlinedIcon
                      sx={{ color: '#FFFFFF', fontSize: 24 }}
                    />
                  }
                  title="Connect & Collaborate"
                  description="Contact practitioners directly to discuss your project and build a resilient future together."
                />
              </Box>
            </Box>
          </Box>
          {/*end how reg works, begin two categories*/}
          <Box
            sx={{
              textAlign: 'center',
              gap: { xs: 4, md: 12 },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              px: { xs: 2, md: 26 },
            }}
          >
            <Box
              sx={{                
                width: '100%',
                mx: 'auto',
              }}
            >
              <Typography component="div" variant="h3" sx={{ mb: 6}}>
                The Registry includes two categories of practitioners
              </Typography>
              <Box sx={{ minHeight: 156, gap: 24 }}>
                <Grid container spacing={8}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box sx={{ minHeight: 140 }}>
                      <Typography variant="h4">
                        Broad service providers
                      </Typography>
                      <Typography component="div" variant="body1">
                         Broad service providers have wide-ranging adaptation expertise, 
                         supporting community efforts to undertake cross-sector climate change 
                         vulnerability assessments, develop adaptation plans, and plan or 
                         implement actions focused on reducing their vulnerability to 
                         climate change impacts.

                      </Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box>
                      <Typography variant="h4">
                        Specialists
                      </Typography>
                      <Typography component="div" variant="body1">
                        Specialists are organizations that focus more narrowly on one or more 
                        specific climate hazards, topics, or sectors, supporting communities 
                        in planning through implementation of adaptation-focused actions 
                        within a specific category (e.g., wildfire resilience, public health, 
                        spatial analysis, ecosystem restoration, insurance systems).

                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </Box>
            </Box>
          </Box>
          {/* End registry includes section, begin how to apply */}
          <Box
            sx={{
              pt: 4,
              pb: 8,
              px: { xs: 2, sm: 4, md: 12 },
            }}
          >
            <Typography
              variant="h3"
              sx={{
                textAlign: 'center',
                color: 'text.secondary',
              }}
            >
              How to apply
            </Typography>
            <Typography component="div" variant="body1" sx={{ textAlign: 'center' }}>
              Be recognized as an expert helping communities build a more
              resilient future!
            </Typography>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                mt: 4,
              }}
            >
              <CallToActionButton
                to="/Howtoapply"
                text="Apply to the Registry"
              />
            </Box>
          </Box>
        </Stack>
      </Container>
      <Footer />
    </>
  );
}
